import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import { useApplications } from '../controllers/useApplications';
import { applicationStatus } from '../models/loanLabels';
import '../styles/loan.css';

function timestamp(item) {
  const seconds = item.submittedAt?.seconds ?? item.submittedAt?._seconds ?? item.createdAt?.seconds ?? item.createdAt?._seconds;
  return seconds ? new Date(seconds * 1000).toLocaleDateString('es-CR') : '';
}

export default function Applications() {
  const { profile } = useAuth();
  const { applications, error, loading } = useApplications();
  const student = profile?.role === 'student';
  const ordered = [...applications].reverse();

  return <div className="loan-flow student-space">
    <p className="micro">SEGUIMIENTO</p>
    <h1>{student ? 'Mis solicitudes.' : 'Solicitudes recibidas.'}</h1>
    <p className="secondary-text">{student ? 'Consultá el avance de tu trámite.' : 'Consultá y revisá los expedientes enviados.'}</p>
    {loading && <p className="note">Cargando...</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {!loading && !error && !ordered.length && <div className="space-next"><p>Todavía no hay solicitudes.</p><Link className="simple-link" to="/app/presentar">Subir documentos</Link></div>}
    <div className="space-list">
      {ordered.map((application, index) => <div className="space-request" key={application.id}>
        <div>
          <strong>{student ? `Solicitud ${ordered.length - index}` : application.applicantName || 'Solicitud de préstamo'}</strong>
          <small>{timestamp(application) || 'En preparación'}</small>
        </div>
        <span>{applicationStatus(application.status)}</span>
        <Link className="simple-link" to={student
          ? application.status === 'pending_documents' || (application.correctionTypes || []).length
            ? `/app/presentar?application=${encodeURIComponent(application.id)}`
            : `/app/messages?application=${encodeURIComponent(application.id)}`
          : `/app/review/${encodeURIComponent(application.id)}`}>{student
            ? application.status === 'pending_documents' ? 'Completar' : (application.correctionTypes || []).length ? 'Corregir' : 'Escribir'
            : 'Revisar'}</Link>
      </div>)}
    </div>
  </div>;
}
