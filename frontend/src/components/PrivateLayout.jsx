import { Link, NavLink, Outlet, Navigate } from 'react-router-dom';
import { signOut, sendEmailVerification } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useAuth } from '../controllers/useAuth';
import { useState } from 'react';
import Brand from './Brand';

const commonLinks = [{ path: '/app', title: 'Resumen' }, { path: '/app/profile', title: 'Mi perfil' }];
const navigation = {
  student: [
    { path: '/app/applications', title: 'Mis solicitudes' },
    { path: '/app/new', title: 'Nueva solicitud' },
    { path: '/app/documents', title: 'Documentación' },
    { path: '/app/incidents', title: 'Soporte e incidencias' }
  ],
  administrator: [{ path: '/app/applications', title: 'Solicitudes' }, { path: '/app/inventory', title: 'Inventario' }],
  supervisor: [{ path: '/app/applications', title: 'Revisión de solicitudes' }],
  delivery: [{ path: '/app/deliveries', title: 'Entregas y devoluciones' }],
  technician: [{ path: '/app/incidents', title: 'Incidencias técnicas' }]
};

function VerifyEmail({ user, refreshSession }) {
  const [message, setMessage] = useState('');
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
  return <main className="onboarding-screen">
    <div className="container-width onboarding-content">
    <Link to="/" className="onboarding-back">Volver al inicio</Link>
    <div className="form-screen">
    <p className="micro">PORTAL APOYOTEC</p><h1>Verifica tu correo.</h1>
    <p className="secondary-text">Enviamos un enlace de verificación a {user.email}. Abre tu correo y confirma tu dirección para continuar.</p>
    <div className="d-flex flex-wrap gap-3 mt-4">
      <button type="button" className="primary-button" onClick={check}>Ya verifiqué mi correo</button>
      <button type="button" className="secondary-action" onClick={resend}>Reenviar correo</button>
      <button type="button" className="secondary-action" onClick={() => signOut(auth)}>Cerrar sesión</button>
    </div>
    {message && <p className="note" role="status">{message}</p>}
    </div>
    </div>
  </main>;
}

export default function PrivateLayout() {
  const { user, profile, loading, profileError, refreshSession } = useAuth();
  if (loading) return <main className="container-width section">Comprobando sesión...</main>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.emailVerified) return <VerifyEmail user={user} refreshSession={refreshSession} />;
  if (profileError) return <main className="container-width section"><h1>No se pudo cargar tu perfil.</h1><p role="alert">{profileError}</p><p className="note">Comprueba la configuración de Firebase Admin en el backend.</p></main>;
  if (!profile || (profile.role === 'student' && !profile.scholarshipType)) return <Navigate to="/create-profile" replace />;
  return <div className="private-layout">
    <aside className="sidebar">
      <Link to="/" className="no-underline"><Brand /></Link>
      <p className="micro mt-5">ESPACIO DE TRABAJO</p>
      <nav aria-label="Menú del portal">
        {[...commonLinks, ...(navigation[profile.role] || [])].map(item =>
          <NavLink key={item.path} end={item.path === '/app'} to={item.path}>{item.title}</NavLink>
        )}
      </nav>
      <div className="sidebar-user">
        <p className="mb-1">{profile.name}</p>
        <small className="text-muted text-capitalize">{profile.role}</small>
        <button type="button" onClick={() => signOut(auth)}>Cerrar sesión</button>
      </div>
    </aside>
    <main className="private-content"><Outlet /></main>
  </div>;
}
