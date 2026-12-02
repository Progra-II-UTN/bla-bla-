import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../controllers/useAuth';
import { createApplication } from '../models/applicationModel';

const options = ['Programación', 'Bases de datos', 'Virtualización', 'Ofimática', 'Diseño', 'Otra'];

export default function NewApplication() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [deviceType, setDeviceType] = useState('Computadora portátil');
  const [needs, setNeeds] = useState([]);
  const [justification, setJustification] = useState('');
  const [guarantor, setGuarantor] = useState({ name: '', identification: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function toggle(value) {
    setNeeds(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }

  async function submit(event) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      await createApplication({ deviceType, needs, justification, guarantor });
      navigate('/app/documents');
    } catch (result) { setError(result.message); }
    finally { setLoading(false); }
  }

  return <div className="form-screen">
    <p className="micro">SOLICITUD · PASO INICIAL</p><h1>Nueva solicitud.</h1>
    <p className="secondary-text">Indica tus necesidades. La organización asignará el dispositivo específico.</p>
    <p className="note">Condición: {profile?.scholarshipType === 'scholarship' ? 'Con beca socioeconómica' : 'Sin beca socioeconómica'}. <Link to="/app/profile">Cambiar</Link></p>
    <form onSubmit={submit} className="simple-form">
      <label>Tipo de dispositivo<select value={deviceType} onChange={event => setDeviceType(event.target.value)}>
        <option>Computadora portátil</option><option>Tableta</option><option>Monitor</option><option>Otro</option>
      </select></label>
      <fieldset><legend>¿Para cuáles actividades lo necesitas?</legend>
        {options.map(option => <label key={option} className="check-option"><input type="checkbox" checked={needs.includes(option)} onChange={() => toggle(option)} /> {option}</label>)}
      </fieldset>
      <label>Justificación académica<textarea required minLength={30} rows="4" value={justification} onChange={event => setJustification(event.target.value)} placeholder="Explica por qué necesitas el préstamo..." /></label>
      <p className="micro mt-3">GARANTE · MÍNIMO UNO</p>
      <label>Nombre del garante<input required value={guarantor.name} onChange={event => setGuarantor({ ...guarantor, name: event.target.value })} /></label>
      <label>Identificación del garante<input required value={guarantor.identification} onChange={event => setGuarantor({ ...guarantor, identification: event.target.value })} /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={loading} className="primary-button">Guardar solicitud</button>
      <p className="note">Se guarda pendiente de documentos. No significa que se haya aprobado.</p>
    </form>
  </div>;
}
