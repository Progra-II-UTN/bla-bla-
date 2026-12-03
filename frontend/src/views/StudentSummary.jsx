import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getApplications } from '../models/applicationModel';
import { api } from '../services/api';
import { summarize } from '../models/studentSummary';
import { scenarios, toneFor } from '../models/studentSummaryScenarios';
import '../styles/student-summary.css';

export default function StudentSummary({profile}) {
  const [params]=useSearchParams();
  const preview=import.meta.env.DEV && params.get('preview')==='1';
  const [index,setIndex]=useState(0);
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(preview) return;
    let alive=true;
    setData(null); setError('');
    (async()=>{
      try {
        const applications=await getApplications();
        const documents=applications.length ? await api('/documents') : [];
        if(alive) setData(summarize(applications,documents));
      } catch(e) { if(alive) setError(e.message); }
    })();
    return ()=>{alive=false;};
  },[preview,attempt,profile?.uid]);
  const name=profile?.name?.trim().split(/\s+/)[0] || 'estudiante';
  const [,title,description,action,note,dateLabel,date]=scenarios[index];
  const sample={title,description,action,note,dateLabel,date,tone:toneFor(index)};
  const current=preview?sample:data;
  return <section className="dashboard-content at-student-summary" aria-label="Resumen del estudiante">
    <h1>Hola, {name}.</h1>
    {preview && <div className="at-preview"><label htmlFor="at-scenario">Vista de desarrollo · datos ilustrativos</label><select id="at-scenario" value={index} onChange={e=>setIndex(Number(e.target.value))}>{scenarios.map((s,i)=><option key={i} value={i}>{s[0]}</option>)}</select><Link to="/app" className="simple-link">Salir de la vista de desarrollo</Link></div>}
    {!current && !error && <p role="status" className="secondary-text">Consultando tu solicitud…</p>}
    {!current && error && <div role="alert"><h2>No pudimos consultar tu trámite</h2><p className="secondary-text">{error}</p><button className="secondary-action" onClick={()=>setAttempt(n=>n+1)}>Volver a intentar</button></div>}
    {current && <>
      <div className={`at-feedback at-${current.tone}`} aria-live="polite"><h2>{current.title}</h2><p>{current.description}</p></div>
      {current.progress && <div className="at-documents"><progress max={current.progress.total} value={current.progress.count} aria-label="Documentos adjuntos"/><p className="at-muted">{current.progress.count} de {current.progress.total} documentos adjuntos</p><ul>{current.progress.rows.map(row=><li key={row.type}><span>{row.label}</span><span className={`at-doc-${row.state}`}>{row.state==='received'?'Adjunto':row.state==='incorrect'?'Por corregir':'Pendiente'}</span></li>)}</ul>{current.optionalSupport && <p className="at-muted">Adjunta también los respaldos socioeconómicos que correspondan.</p>}</div>}
      {preview && index===1 && <div className="at-documents"><progress max="5" value="3" aria-label="Documentos adjuntos"/><p className="at-muted">3 de 5 documentos adjuntos</p></div>}
      {current.date && <div className="at-detail"><small>{current.dateLabel}</small><strong>{current.date}</strong></div>}
      {current.note && <p className="at-message">{current.note}</p>}
      {!preview && current.path && <Link className="at-summary-action simple-link" to={current.path}>{current.action} <span aria-hidden="true">→</span></Link>}
      {preview && <p className="at-summary-action at-muted">{current.action} <span aria-hidden="true">→</span> (vista previa)</p>}
    </>}
  </section>;
}
