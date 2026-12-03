import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import StudentSummary from './StudentSummary';

const byRole = {
  student: ['Revisa tus requisitos y presenta la documentación.', '/app/new', 'Iniciar solicitud'],
  administrator: ['Administración de usuarios y activos: pendientes de implementar.', '/app/applications', 'Ver solicitudes'],
  supervisor: ['Revisión documental y validación administrativa.', '/app/applications', 'Ver solicitudes'],
  delivery: ['Registro de entrega y devolución: módulo previsto.', '/app/deliveries', 'Ver módulo'],
  technician: ['Gestión de incidencias y bitácora: módulo previsto.', '/app/incidents', 'Ver módulo']
};

export default function Dashboard() {
  const { profile } = useAuth();
  if (profile?.role === 'student') return <StudentSummary profile={profile} />;
  const [description, path, action] = byRole[profile?.role] || byRole.student;
  return <div className="dashboard-content">
    <p className="micro">PORTAL PRIVADO</p>
    <h1>Hola, {profile?.name?.split(' ')[0] || 'estudiante'}.</h1>
    <p className="secondary-text">{description}</p>
    <div className="info-row"><span>Tu rol</span><strong className="text-capitalize">{profile?.role}</strong></div>
    <div className="info-row"><span>Estado del proyecto</span><strong>Base funcional · Fase inicial</strong></div>
    <Link className="simple-link mt-4 d-inline-block" to={path}>{action}</Link>
  </div>;
}
