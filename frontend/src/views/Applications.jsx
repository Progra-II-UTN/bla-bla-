import { Link } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import { useApplications } from '../controllers/useApplications';

export default function Applications() {
  const { profile } = useAuth();
  const { applications, error } = useApplications();
  return <><p className="micro">GESTIÓN DE PRÉSTAMOS</p><h1>Solicitudes.</h1>
    <p className="secondary-text">Registro de solicitudes creadas desde la plataforma.</p>
    {profile.role === 'student' && <Link className="simple-link" to="/app/new">Crear solicitud</Link>}
    {error && <p role="alert" className="error mt-4">{error}</p>}
    <div className="table-responsive mt-4"><table className="clean-table"><thead><tr><th>Solicitud</th><th>Tipo</th><th>Estado</th></tr></thead>
      <tbody>{applications.map(application => <tr key={application.id}>
        <td>{application.id.slice(0, 9)}...</td>
        <td>{application.deviceType}</td>
        <td>{application.status?.replaceAll('_', ' ')}</td>
      </tr>)}
      {!applications.length && <tr><td colSpan="3" className="text-muted">No hay solicitudes para mostrar.</td></tr>}</tbody>
    </table></div>
    <p className="note">La revisión, asignación y entrega se integrarán en la siguiente etapa.</p>
  </>;
}
