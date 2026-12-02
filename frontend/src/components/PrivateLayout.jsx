import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { signOut, sendEmailVerification } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useAuth } from '../controllers/useAuth';
import { useState } from 'react';
import Brand from './Brand';

const navigation = {
  student: [
    { path: '/app', title: 'Inicio' },
    { path: '/app/presentar', title: 'Mis documentos' },
    { path: '/app/applications', title: 'Seguimiento' },
    { path: '/app/messages', title: 'Mensajes' },
    { path: '/app/incidents', title: 'Reportar problema' },
    { path: '/app/profile', title: 'Mi perfil' }
  ],
  administrator: [
    { path: '/app', title: 'Inicio' },
    { path: '/app/applications', title: 'Solicitudes' },
    { path: '/app/messages', title: 'Mensajes' },
    { path: '/app/incidents', title: 'Reportes' },
    { path: '/app/profile', title: 'Mi perfil' }
  ],
  supervisor: [
    { path: '/app', title: 'Inicio' },
    { path: '/app/applications', title: 'Solicitudes' },
    { path: '/app/messages', title: 'Mensajes' },
    { path: '/app/incidents', title: 'Reportes' },
    { path: '/app/profile', title: 'Mi perfil' }
  ],
  delivery: [{ path: '/app', title: 'Inicio' }, { path: '/app/deliveries', title: 'Entregas y devoluciones' }, { path: '/app/profile', title: 'Mi perfil' }],
  technician: [{ path: '/app', title: 'Inicio' }, { path: '/app/incidents', title: 'Reportes' }, { path: '/app/profile', title: 'Mi perfil' }]
};

function VerifyEmail({ user, refreshSession }) {
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  async function resend() {
    try { await sendEmailVerification(user); setMessage('Te enviamos un nuevo enlace de verificación.'); }
    catch (error) { setMessage(error.message); }
  }
  async function check() {
    try {
      await refreshSession();
      if (!auth.currentUser?.emailVerified) setMessage('El correo todavía no aparece como verificado.');
    } catch (error) { setMessage(error.message); }
  }
  async function logout() {
    navigate('/', { replace: true });
    await signOut(auth);
  }
  return <main className="onboarding-screen">
    <div className="container-width onboarding-content">
      <Link to="/" className="onboarding-back">Volver al inicio</Link>
      <div className="form-screen">
        <p className="micro">PORTAL APOYOTEC</p><h1>Verifica tu correo.</h1>
        <p className="secondary-text">Enviamos un enlace de verificación a {user.email}. Abre tu correo y confirma tu dirección para continuar.</p>
        <div className="d-flex flex-wrap gap-3 mt-4">
          <button type="button" className="primary-button" onClick={check}>Ya verifiqué mi correo</button>
          <button type="button" className="secondary-action" onClick={resend}>Reenviar correo</button>
          <button type="button" className="secondary-action" onClick={logout}>Cerrar sesión</button>
        </div>
        {message && <p className="note" role="status">{message}</p>}
      </div>
    </div>
  </main>;
}

export default function PrivateLayout() {
  const navigate = useNavigate();
  const { user, profile, loading, profileError, refreshSession } = useAuth();
  const [logoutError, setLogoutError] = useState('');

  async function logout() {
    navigate('/', { replace: true });
    try { await signOut(auth); }
    catch { setLogoutError('No se pudo cerrar la sesión. Inténtalo nuevamente.'); }
  }

  if (loading) return <main className="container-width section">Comprobando sesión...</main>;
  if (!user) return <Navigate to="/" replace />;
  if (!user.emailVerified) return <VerifyEmail user={user} refreshSession={refreshSession} />;
  if (profileError) return <main className="container-width section"><h1>No se pudo cargar tu perfil.</h1><p role="alert">{profileError}</p><Link to="/">Volver al inicio</Link></main>;
  if (!profile || (profile.role === 'student' && !profile.scholarshipType)) return <Navigate to="/create-profile" replace />;

  const roleLabel = {
    student: 'Estudiante', supervisor: 'Supervisor', administrator: 'Administrador',
    delivery: 'Entrega y devolución', technician: 'Técnico'
  }[profile.role] || 'Usuario';

  return <div className="private-layout">
    <aside className="sidebar">
      <Link to="/" className="no-underline"><Brand /></Link>
      <p className="micro mt-5">MI ESPACIO</p>
      <nav aria-label="Menú del portal">
        {(navigation[profile.role] || navigation.student).map(item =>
          <NavLink key={item.path} end={item.path === '/app'} to={item.path}>{item.title}</NavLink>
        )}
      </nav>
      <div className="sidebar-user">
        <p className="mb-1">{profile.name}</p>
        <small className="text-muted">{roleLabel}</small>
        <button type="button" onClick={logout}>Cerrar sesión</button>
        {logoutError && <p role="alert" className="error">{logoutError}</p>}
      </div>
    </aside>
    <main className="private-content"><Outlet /></main>
  </div>;
}
