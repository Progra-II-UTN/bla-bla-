import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import StudentSummary from './StudentSummary';
import '../styles/administration.css';
const sections={
  administrator:[['Inventario','Administra los equipos y su disponibilidad.','/app/inventory'],['Usuarios','Gestiona los roles y el acceso al portal.','/app/users'],['Solicitudes','Consulta los expedientes de préstamo.','/app/applications']],
  supervisor:[['Solicitudes','Revisa los expedientes de préstamo.','/app/applications'],['Inventario','Consulta los equipos disponibles.','/app/inventory']],
  delivery:[['Entregas y devoluciones','Consulta el módulo de entrega.','/app/deliveries']],
  technician:[]
};
export default function Dashboard(){
  const {profile}=useAuth();if(profile?.role==='student')return <StudentSummary profile={profile}/>;
  const links=sections[profile?.role]||[];
  return <section className="dashboard-content"><h1>Hola, {profile?.name?.trim().split(/\s+/)[0]||'usuario'}</h1>{links.map(([title,description,path])=><div className="admin-detail" key={path}><h2><Link className="simple-link" to={path}>{title}</Link></h2><p className="secondary-text">{description}</p></div>)}</section>;
}
