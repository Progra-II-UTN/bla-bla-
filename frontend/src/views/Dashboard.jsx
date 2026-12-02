import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import { useApplications } from '../controllers/useApplications';
import { getDocuments } from '../models/applicationModel';
import { getMessages } from '../models/portalModel';
import { applicationStatus, requiredDocuments } from '../models/loanLabels';
import '../styles/loan.css';

function dateValue(item) { return item.createdAt?.seconds ?? item.createdAt?._seconds ?? 0; }

export default function Dashboard() {
  const { profile } = useAuth();
  const { applications, error, loading } = useApplications();
  const [documents, setDocuments] = useState([]);
  const [reply, setReply] = useState(null);
  const student = profile?.role === 'student';
  const last = [...applications].sort((a, b) => dateValue(b) - dateValue(a))[0];
  const correction = (last?.correctionTypes || []).length;
  const isDraft = last?.status === 'pending_documents';
  const progress = requiredDocuments(last?.scholarshipType);
  const received = progress.filter(item => documents.some(doc => doc.type === item.type)).length;

  useEffect(() => {
    if (!student || !last?.id) return undefined;
    let active = true;
    Promise.all([getDocuments(last.id), getMessages(last.id)]).then(([files, messages]) => {
      if (!active) return;
      setDocuments(files);
      setReply([...messages].reverse().find(item => item.authorRole !== 'student') || null);
    }).catch(() => {});
    return () => { active = false; };
  }, [last?.id, student]);

  const next = !last
    ? { label: 'Subir documentos', path: '/app/presentar', text: 'Comenzá adjuntando los documentos de tu solicitud.' }
    : isDraft
      ? { label: 'Continuar carga', path: '/app/presentar', text: `Te faltan ${Math.max(0, progress.length - received)} documentos para enviar la solicitud.` }
      : correction
        ? { label: 'Corregir documento', path: `/app/presentar?application=${encodeURIComponent(last.id)}`, text: 'La supervisión habilitó un documento para que lo vuelvas a adjuntar.' }
        : { label: 'Consultar estado', path: '/app/applications', text: 'Podés consultar cómo avanza tu solicitud en Seguimiento.' };

  return <div className="dashboard-content student-space">
    <p className="micro">MI ESPACIO</p>
    <h1>Hola, {profile?.name?.split(' ')[0] || 'estudiante'}.</h1>
    <p className="secondary-text">{student ? 'Este es el estado actual de tu trámite.' : 'Bienvenido al espacio de gestión de ApoyoTec.'}</p>
    {student ? <>
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && !error && <>
        <div className="space-status-row"><span>Mi solicitud</span><strong>{last ? applicationStatus(last.status) : 'Aún no presentada'}</strong></div>
        <div className="space-next">
          <p className="micro">SIGUIENTE PASO</p>
          <p>{next.text}</p>
          <Link className="simple-link" to={next.path}>{next.label}</Link>
        </div>
        {reply && <div className="space-reply"><p className="micro">MENSAJE DE SUPERVISIÓN</p><p>{reply.text.length > 180 ? `${reply.text.slice(0, 180)}…` : reply.text}</p><Link className="simple-link" to="/app/messages">Responder</Link></div>}
      </>}
      {loading && <p className="note">Consultando tu solicitud...</p>}
    </> : <div className="space-next">
      <p>{profile?.role === 'technician' ? 'Consultá los problemas reportados.' : 'Consultá las solicitudes y comunicaciones pendientes.'}</p>
      <Link className="simple-link" to={profile?.role === 'technician' ? '/app/incidents' : '/app/applications'}>Ir a gestiones</Link>
    </div>}
  </div>;
}
