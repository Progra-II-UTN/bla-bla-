import { useEffect,useRef,useState } from 'react';
import { useNavigate,useSearchParams } from 'react-router-dom';
import { createApplication,getApplications,getDocuments,uploadDocument,submitApplication,viewDocument } from '../models/applicationModel';
import { requiredDocuments,applicationStatus } from '../models/loanLabels';
import { useAuth } from '../controllers/useAuth';
import '../styles/loan.css';
import '../styles/document-validation.css';
const stamp=v=>typeof v==='number'?v:(v?.seconds??v?._seconds??0)*1000+(v?.nanoseconds??v?._nanoseconds??0)/1e6;
const chronological=item=>stamp(item.createdAt);
const newest=(records,type)=>records.filter(item=>item.type===type).sort((a,b)=>chronological(b)-chronological(a)||String(b.id).localeCompare(String(a.id)))[0];
const accepted=record=>['validated','manual_review'].includes(record?.validation?.status);
const label=record=>!record?'Sin adjuntar':record.validation?.status==='validated'?'Validado automáticamente':record.validation?.status==='manual_review'?'Recibido · revisión manual':'Adjunto · requiere nueva validación';
const messages=e=>e.issues?.length?[...new Set(e.issues.map(i=>i.message))]:[e.message];
export default function Documents(){
  const navigate=useNavigate();const [params,setParams]=useSearchParams();const {profile,refreshProfile}=useAuth();
  const [applications,setApplications]=useState([]);const [applicationId,setApplicationId]=useState(params.get('application')||'');const [records,setRecords]=useState([]);
  const [busy,setBusy]=useState('');const [error,setError]=useState('');const [message,setMessage]=useState('');const [loading,setLoading]=useState(true);const [documentsLoading,setDocumentsLoading]=useState(false);const [issues,setIssues]=useState({});
  const requestVersion=useRef(0);
  const application=applications.find(item=>item.id===applicationId);
  const scholarshipType=application?.scholarshipType||profile?.scholarshipType;
  const items=requiredDocuments(scholarshipType);const draft=!application||application.status==='pending_documents';const corrections=application?.correctionTypes||[];
  const received=items.filter(item=>accepted(newest(records,item.type))||(!draft&&newest(records,item.type))).length;
  const complete=received===items.length&&!Object.values(issues).some(v=>v.length)&&!documentsLoading;
  useEffect(()=>{let active=true;getApplications().then(result=>{if(!active)return;const ordered=[...result].sort((a,b)=>chronological(b)-chronological(a));setApplications(ordered);const requested=params.get('application');setApplicationId(ordered.find(a=>a.id===requested)?.id||ordered[0]?.id||'');}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  useEffect(()=>{if(!applicationId){setRecords([]);return;}let active=true;const version=++requestVersion.current;setDocumentsLoading(true);getDocuments(applicationId).then(result=>{if(active&&version===requestVersion.current)setRecords(result);}).catch(e=>{if(active&&version===requestVersion.current)setError(e.message);}).finally(()=>{if(active&&version===requestVersion.current)setDocumentsLoading(false);});return()=>{active=false;};},[applicationId]);
  async function attach(type,file){
    if(!file||busy)return;setError('');setMessage('');setIssues(old=>({...old,[type]:[]}));
    if(!file.name.toLowerCase().endsWith('.pdf')||file.size>8*1024*1024){setIssues(old=>({...old,[type]:['Selecciona un archivo PDF de hasta 8 MB.']}));return;}
    setBusy(type);
    try{
      let id=applicationId;
      if(!id){const created=await createApplication({});id=created.id;setApplications(current=>[{...created,scholarshipType},...current.filter(a=>a.id!==id)]);setApplicationId(id);setParams({application:id},{replace:true});}
      const uploaded=await uploadDocument(file,type,id);++requestVersion.current;setRecords(await getDocuments(id));setDocumentsLoading(false);
      setMessage(uploaded.validation?.status==='validated'?'Documento validado automáticamente y guardado.':'Documento recibido. Los apartados pendientes serán revisados por el supervisor.');
      if(!draft){const updated=await getApplications();setApplications(updated.sort((a,b)=>chronological(b)-chronological(a)));}
    }catch(e){setIssues(old=>({...old,[type]:messages(e)}));}finally{setBusy('');setDocumentsLoading(false);}
  }
  async function newApplication(){
    if(busy)return;setBusy('new');setError('');setMessage('');
    try{const created=await createApplication({});const updated=await getApplications();setApplications(updated.sort((a,b)=>chronological(b)-chronological(a)));setRecords([]);setIssues({});setApplicationId(created.id);setParams({application:created.id},{replace:true});}
    catch(e){setError(messages(e).join(' '));}finally{setBusy('');}
  }
  async function open(id){setError('');try{await viewDocument(id);}catch(e){setError(e.message);}}
  async function send(){if(!applicationId||!complete||busy)return;if(!window.confirm('¿Enviar los documentos a revisión?'))return;setBusy('submit');setError('');try{await submitApplication(applicationId);await refreshProfile();navigate('/app');}catch(e){const grouped={};for(const i of e.issues||[]){const t=i.documentType||(items.some(x=>x.type===i.field)?i.field:null);if(t)(grouped[t]||=[]).push(i.message);}if(Object.keys(grouped).length)setIssues(old=>({...old,...grouped}));setError(e.issues?.length?'No se pudo enviar la solicitud. Revisa las observaciones indicadas. '+messages(e).filter(m=>!Object.values(grouped).flat().includes(m)).join(' '):e.message);}finally{setBusy('');}}
  return <div className="loan-flow student-space">
    <h1>Mi solicitud.</h1><p className="secondary-text">Adjunta los documentos en PDF. La boleta de matrícula y el formulario se comprobarán automáticamente; los demás apartados serán revisados por el supervisor.</p>
    {loading&&<p className="note" role="status">Cargando...</p>}
    {!loading&&<>
      {applications.length>1&&<label className="space-select-label">Solicitud<select value={applicationId} disabled={Boolean(busy)} onChange={event=>{setRecords([]);setApplicationId(event.target.value);setParams({application:event.target.value});setMessage('');setError('');setIssues({});}}>{applications.map((item,i)=><option key={item.id} value={item.id}>Solicitud {applications.length-i} · {item.academicTerm||applicationStatus(item.status)}</option>)}</select></label>}
      {!draft&&<button type="button" className="secondary-action" disabled={Boolean(busy)} onClick={newApplication}>{busy==='new'?'Consultando…':'Iniciar otra solicitud'}</button>}
      <div className="space-progress"><span>Documentos</span><strong>{received} de {items.length} archivos</strong></div><div className="space-progress-line"><span style={{width:`${items.length?received/items.length*100:0}%`}}/></div>
      {corrections.length>0&&!draft&&<p className="space-notice">La supervisión habilitó la corrección de {corrections.length===1?'un documento':`${corrections.length} documentos`}. Puedes reemplazarlos aquí.</p>}
      <div className="space-documents">{items.map(item=>{
        const record=newest(records,item.type);const allowed=draft||corrections.includes(item.type);const inputId=`student-file-${item.type}`;const errors=issues[item.type]||[];
        return <div key={item.type} className="document-validation-item"><div className="space-document"><div className="space-document-name"><span className={`space-dot${accepted(record)?' complete':''}`} aria-hidden="true">{accepted(record)?'✓':''}</span><div><strong>{item.label}</strong><small>{busy===item.type?'Comprobando documento…':label(record)}</small></div></div><div className="space-document-actions">
          {record&&<button type="button" onClick={()=>open(record.id)} disabled={Boolean(busy)}>Ver PDF</button>}
          {allowed&&<><input className="space-file-input" id={inputId} type="file" accept=".pdf,application/pdf" disabled={Boolean(busy)||documentsLoading} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)attach(item.type,file);}}/><label className={busy||documentsLoading?'disabled':''} htmlFor={inputId}>{busy===item.type?'Validando…':record?'Reemplazar':'Subir PDF'}</label></>}
        </div></div>
        {errors.length>0&&<div className="document-validation-error" role="alert"><strong>Revisa este documento</strong><ul>{errors.map((m,i)=><li key={i}>{m}</li>)}</ul>{record&&<p>Se conserva el archivo anterior. Adjunta una versión corregida para continuar.</p>}</div>}
        {!errors.length&&record?.validation?.notes?.length>0&&<p className="document-validation-note">{record.validation.notes.join(' ')}</p>}
        {!errors.length&&record&&!record.validation&&draft&&<p className="document-validation-note">Vuelve a adjuntar el archivo para aplicar las comprobaciones de la convocatoria.</p>}
        </div>;
      })}</div>
      {error&&<p role="alert" className="error mt-4">{error}</p>}{message&&<p role="status" className="note mt-4">{message}</p>}
      <div className="space-footer-action">{draft?<><button className="primary-button" type="button" disabled={!complete||Boolean(busy)} onClick={send}>{busy==='submit'?'Verificando y enviando…':'Enviar solicitud'}</button>{!complete&&<span>Disponible cuando todos los documentos requeridos estén recibidos y sin correcciones pendientes.</span>}</>:<p>Los archivos quedan protegidos. Si se solicita una corrección, se habilitará el documento correspondiente.</p>}</div>
    </>}
  </div>;
}
