import { Link } from 'react-router-dom';
import Brand from './Brand';
import { useAuth } from '../controllers/useAuth';

export default function Header() {
  const { user } = useAuth();
  return <header className="header">
    <div className="container-width d-flex align-items-center justify-content-between">
      <Link to="/" className="no-underline"><Brand /></Link>
      <nav aria-label="Navegación principal" className="d-flex gap-4 align-items-center">
        <Link to="/">Inicio</Link>
        <Link to="/how-it-works">Proceso</Link>
        <Link to="/about">Nosotros</Link>
        <Link to={user ? '/app' : '/login'} className="nav-login">
          {user ? 'Mi espacio' : 'Acceder'}
        </Link>
      </nav>
    </div>
  </header>;
}
