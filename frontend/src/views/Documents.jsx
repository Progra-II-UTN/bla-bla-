import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createApplication, getApplications, getDocuments, uploadDocument, submitApplication, viewDocument } from '../models/applicationModel';
import { requiredDocuments, applicationStatus } from '../models/loanLabels';
import { useAuth } from '../controllers/useAuth';
import '../styles/loan.css';

function newest(records, type) {
  return records.filter(item => item.type === type).sort((a, b) =>
    (b.createdAt?.seconds ?? b.createdAt?._seconds ?? 0) - (a.createdAt?.seconds ?? a.createdAt?._seconds ?? 0))[0];
}

function chronological(item) { return item.createdAt?.seconds ?? item.createdAt?._seconds ?? 0; }

export default function Documents() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { profile, refreshProfile } = useAuth();
  const [applications, setApplications] = useState([]);
  const [applicationId, setApplicationId] = useState(params.get('application') || '');
  const [records, setRecords] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const application = applications.find(item => item.id === applicationId);
  const scholarshipType = application?.scholarshipType || profile?.scholarshipType;
  const items = requiredDocuments(scholarshipType);
  const received = items.filter(item => newest(records, item.type)).length;
  const complete = received === items.length;
  const draft = !application || application.status === 'pending_documents';
  const corrections = application?.correctionTypes || [];

  useEffect(() => {
    let active = true;
    getApplications().then(result => {
      if (!active) return;
      const ordered = [...result].sort((a, b) => chronological(b) - chronological(a));
      setApplications(ordered);
      const requested = params.get('application');
      setApplicationId(ordered.find(a => a.id === requested)?.id || ordered[0]?.id || '');
    }).catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!applicationId) { setRecords([]); return undefined; }
    let active = true;
    setRecords([]);
    getDocuments(applicationId).then(result => { if (active) setRecords(result); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [applicationId]);

  async function attach(type, file) {
    if (!file || busy) return;
    setError(''); setMessage('');
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size > 8 * 1024 * 1024) {
      setError('Seleccioná un archivo PDF de hasta 8 MB.'); return;
    }
    setBusy(type);
    try {
      let id = applicationId;
      if (!id) {
        const created = await createApplication({});
        id = created.id;
        setApplications(current => [{ ...created, scholarshipType }, ...current]);
        setApplicationId(id);
        setParams({ application: id }, { replace: true });
      }
      await uploadDocument(file, type, id);
      setRecords(await getDocuments(id));
      setMessage('Documento guardado correctamente.');
      if (!draft) {
        const updated = await getApplications();
        setApplications(updated.sort((a, b) => chronological(b) - chronological(a)));
      }
    } catch (e) { setError(e.message); }
    finally { setBusy(''); }
  }

  async function open(id) {
    setError('');
    try { await viewDocument(id); } catch (e) { setError(e.message); }
  }

  async function send() {
    if (!applicationId || !complete || busy) return;
    if (!window.confirm('¿Enviar los documentos a revisión?')) return;
    setBusy('submit'); setError('');
    try {
      await submitApplication(applicationId);
      await refreshProfile();
      navigate('/app/applications');
    } catch (e) { setError(e.message); }
    finally { setBusy(''); }
  }

  return <div className="loan-flow student-space">
    <p className="micro">DOCUMENTACIÓN</p>
    <h1>Mis documentos.</h1>
    <p className="secondary-text">Subí los PDF necesarios para presentar tu solicitud.</p>
    {loading && <p className="note" role="status">Cargando...</p>}
    {!loading && <>
      {applications.length > 1 && <label className="space-select-label">Solicitud
        <select value={applicationId} onChange={event => {
          setApplicationId(event.target.value);
          setParams({ application: event.target.value });
          setMessage(''); setError('');
        }}>
          {applications.map((item, i) => <option key={item.id} value={item.id}>Solicitud {applications.length - i} · {applicationStatus(item.status)}</option>)}
        </select>
      </label>}
      <div className="space-progress">
        <span>{draft ? 'Por completar' : applicationStatus(application?.status)}</span>
        <strong>{received} de {items.length} archivos</strong>
      </div>
      <div className="space-progress-line"><span style={{ width: `${items.length ? received / items.length * 100 : 0}%` }}/></div>
      {corrections.length > 0 && !draft && <p className="space-notice">La supervisión habilitó la corrección de {corrections.length === 1 ? 'un documento' : `${corrections.length} documentos`}. Podés reemplazarlo aquí.</p>}
      <div className="space-documents">
        {items.map(item => {
          const record = newest(records, item.type);
          const allowed = draft || corrections.includes(item.type);
          const inputId = `student-file-${item.type}`;
          return <div key={item.type} className="space-document">
            <div className="space-document-name">
              <span className={`space-dot${record ? ' complete' : ''}`} aria-hidden="true">{record ? '✓' : ''}</span>
              <div><strong>{item.label}</strong><small>{busy === item.type ? 'Subiendo archivo...' : record ? 'Recibido' : 'Sin adjuntar'}</small></div>
            </div>
            <div className="space-document-actions">
              {record && <button type="button" onClick={() => open(record.id)} disabled={Boolean(busy)}>Ver PDF</button>}
              {allowed && <>
                <input className="space-file-input" id={inputId} type="file" accept=".pdf,application/pdf" disabled={Boolean(busy)} onChange={event => {
                  const file = event.target.files?.[0]; event.target.value = '';
                  if (file) attach(item.type, file);
                }}/>
                <label className={busy ? 'disabled' : ''} htmlFor={inputId}>{busy === item.type ? 'Subiendo...' : record ? 'Reemplazar' : 'Subir PDF'}</label>
              </>}
            </div>
          </div>;
        })}
      </div>
      {error && <p role="alert" className="error mt-4">{error}</p>}
      {message && <p role="status" className="note mt-4">{message}</p>}
      <div className="space-footer-action">
        {draft ? <>
          <button className="primary-button" type="button" disabled={!complete || Boolean(busy)} onClick={send}>{busy === 'submit' ? 'Enviando...' : 'Enviar solicitud'}</button>
          {!complete && <span>Completá los archivos pendientes para continuar.</span>}
        </> : <>
          <p>Los documentos enviados solo podrán modificarse con autorización de la supervisión.</p>
          <Link className="simple-link" to="/app/messages">Solicitar una corrección</Link>
        </>}
      </div>
    </>}
  </div>;
}
