import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import { useApplications } from '../controllers/useApplications';
import { getDocuments } from '../models/applicationModel';
import { applicationStatus, requiredDocuments } from '../models/loanLabels';
import '../styles/loan.css';

function dateValue(item) {
  return item.createdAt?.seconds ?? item.createdAt?._seconds ?? 0;
}

function nextAction(application, missing, hasCorrection) {
  if (!application) return { text: 'Adjuntá los documentos para comenzar.', label: 'Presentar solicitud', to: '/app/presentar' };
  if (application.status === 'pending_documents') return {
    text: missing ? `Te faltan ${missing} ${missing === 1 ? 'archivo' : 'archivos'} para completar la solicitud.` : 'Tus archivos están listos para enviarse.',
    label: 'Continuar solicitud', to: `/app/presentar?application=${encodeURIComponent(application.id)}`
  };
  if (hasCorrection) return {
    text: 'Se habilitó una corrección. Podés adjuntar el documento solicitado.',
    label: 'Corregir documento', to: `/app/presentar?application=${encodeURIComponent(application.id)}`
  };
  if (application.status === 'pending_review') return { text: 'Tu solicitud está siendo revisada. No necesitás realizar otra acción por ahora.' };
  if (application.status === 'approved') return { text: 'Tu solicitud fue aprobada. Consultá las próximas indicaciones cuando estén disponibles.' };
  if (application.status === 'rejected') return { text: 'Tu solicitud no fue aprobada. Podés contactar a supervisión si tenés alguna consulta.', label: 'Consultar a soporte', to: '/app/support' };
  if (application.status === 'delivered') return { text: 'Tu equipo fue entregado. Si necesitás ayuda, podés contactar a supervisión.' };
  if (application.status === 'returned') return { text: 'La devolución del equipo quedó registrada.' };
  return { text: 'La solicitud continúa en seguimiento.' };
}

function currentStage(status) {
  if (!status || status === 'pending_documents') return 0;
  if (status === 'pending_review') return 1;
  return 2;
}

export default function Dashboard() {
  const { profile } = useAuth();
  const { applications, error, loading } = useApplications();
  const [documents, setDocuments] = useState([]);
  const [documentError, setDocumentError] = useState('');
  const student = profile?.role === 'student';
  const latest = [...applications].sort((a, b) => dateValue(b) - dateValue(a))[0];
  const draft = latest?.status === 'pending_documents';
  const required = requiredDocuments(latest?.scholarshipType || profile?.scholarshipType);
  const count = required.filter(item => documents.some(doc => doc.type === item.type)).length;
  const missing = Math.max(0, required.length - count);
  const action = nextAction(latest, missing, Boolean(latest?.correctionTypes?.length));
  const stage = currentStage(latest?.status);

  useEffect(() => {
    if (!student || !latest?.id || !draft) { setDocuments([]); setDocumentError(''); return undefined; }
    let active = true;
    getDocuments(latest.id).then(files => { if (active) setDocuments(files); })
      .catch(result => { if (active) setDocumentError(result.message); });
    return () => { active = false; };
  }, [latest?.id, draft, student]);

  return <div className="dashboard-content student-space">
    <p className="micro">RESUMEN</p>
    <h1>Hola, {profile?.name?.split(' ')[0] || 'estudiante'}.</h1>
    <p className="secondary-text">{student ? 'Consultá cómo avanza tu trámite.' : 'Consultá las gestiones pendientes.'}</p>
    {student ? <>
      {loading && <p className="note" role="status">Cargando información...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {documentError && <p className="error" role="alert">No fue posible consultar los documentos: {documentError}</p>}
      {!loading && !error && <>
        <div className="space-status-row"><span>Estado actual</span><strong>{latest ? applicationStatus(latest.status) : 'Sin solicitud'}</strong></div>
        {draft && <div className="space-status-row space-status-secondary"><span>Archivos adjuntados</span><strong>{count} de {required.length}</strong></div>}
        {latest && <div className="summary-tracking" aria-label="Avance del trámite">
          <p className="micro">AVANCE</p>
          <ol className="summary-tracking-steps">
            {['Documentación', 'Revisión', 'Resolución'].map((item, index) => <li key={item} className={index === stage ? 'is-current' : index < stage ? 'is-complete' : ''} aria-current={index === stage ? 'step' : undefined}>
              <span className="summary-step-number">{index < stage ? '✓' : String(index + 1).padStart(2, '0')}</span>
              <span>{item}</span>
            </li>)}
          </ol>
        </div>}
        <div className="space-next summary-next">
          <p className="micro">SIGUIENTE PASO</p>
          <p>{action.text}</p>
          {action.to && <Link className="simple-link" to={action.to}>{action.label}</Link>}
        </div>
      </>}
    </> : <div className="space-next">
      <p>{profile?.role === 'technician' ? 'Consultá los problemas asignados.' : 'Consultá las solicitudes y casos pendientes de atención.'}</p>
      {['supervisor', 'administrator'].includes(profile?.role) && <Link className="simple-link" to="/app/applications">Ver solicitudes</Link>}
    </div>}
  </div>;
}
