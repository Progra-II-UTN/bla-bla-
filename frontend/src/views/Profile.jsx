import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveProfile } from '../models/userModel';
import { useAuth } from '../controllers/useAuth';
import '../styles/profile.css';

export default function Profile() {
  const { profile, user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [studentNumber, setStudentNumber] = useState(profile?.studentNumber || '');
  const [scholarshipType, setScholarshipType] = useState(profile?.scholarshipType || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isStudent = !profile || profile.role === 'student';
  const isNew = isStudent && !profile?.scholarshipType;
  const locked = Boolean(profile?.scholarshipLocked);

  async function save(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await saveProfile({ name, studentNumber, scholarshipType: locked ? profile.scholarshipType : scholarshipType });
      await refreshProfile();
      navigate(isNew ? '/app/new' : '/app');
    } catch (result) { setError(result.message); }
    finally { setLoading(false); }
  }

  const scholarshipLabel = profile?.scholarshipType === 'scholarship'
    ? 'Con beca socioeconómica vigente' : 'Sin beca socioeconómica';

  return <div className="form-screen profile-form">
    <p className="micro">MI CUENTA</p>
    <h1>{isNew ? 'Completa tu perfil.' : 'Mi perfil.'}</h1>
    <p className="secondary-text">{isNew
      ? 'Indica tu condición de beca para continuar con la solicitud de préstamo.'
      : 'Consulta y actualiza tus datos personales.'}</p>
    <form className="simple-form" onSubmit={save}>
      <label>Nombre completo<input value={name} onChange={event => setName(event.target.value)} required /></label>
      <div className="profile-email-block">
        <span className="profile-email-label">Correo electrónico de acceso</span>
        <p className="profile-email-value">{user?.email || ''}</p>
      </div>
      <label>Carné universitario (opcional)<input value={studentNumber} onChange={event => setStudentNumber(event.target.value)} /></label>
      {isStudent && (locked
        ? <div className="profile-scholarship-locked">
            <p className="profile-email-label">Condición de beca</p>
            <p>{scholarshipLabel}</p>
            <p className="note">Esta condición quedó registrada al enviar tu solicitud.</p>
          </div>
        : <fieldset className="scholarship-fieldset">
            <legend>¿Cuentas con beca socioeconómica?</legend>
            <div className="scholarship-options">
              <label className={scholarshipType === 'scholarship' ? 'chosen' : ''}>
                <input type="radio" name="scholarshipType" value="scholarship" checked={scholarshipType === 'scholarship'} onChange={() => setScholarshipType('scholarship')} required />
                <span>Con beca vigente</span>
              </label>
              <label className={scholarshipType === 'nonScholarship' ? 'chosen' : ''}>
                <input type="radio" name="scholarshipType" value="nonScholarship" checked={scholarshipType === 'nonScholarship'} onChange={() => setScholarshipType('nonScholarship')} required />
                <span>Sin beca socioeconómica</span>
              </label>
            </div>
            <p className="note">Después de enviar una solicitud, esta condición no podrá modificarse.</p>
          </fieldset>)}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary-button" disabled={loading}>{loading ? 'Guardando...' : isNew ? 'Continuar' : 'Guardar cambios'}</button>
    </form>
  </div>;
}
