import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApplications, uploadDocument } from '../models/applicationModel';
import { useAuth } from '../controllers/useAuth';

const commonDocuments = [
  { type: 'enrollment', label: 'Boleta de matrícula (AVATAR)' },
  { type: 'application', label: 'Formulario de solicitud de préstamo' },
  { type: 'student_identification', label: 'Identificación del estudiante (ambos lados)' },
  { type: 'guarantor', label: 'Compromiso de la persona garante' },
  { type: 'guarantor_identification', label: 'Identificación de la persona garante (ambos lados)' }
];

export default function Documents() {
  const { profile } = useAuth();
  const [type, setType] = useState('enrollment');
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [applications, setApplications] = useState([]);
  const [applicationId, setApplicationId] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const isNonScholarship = profile?.scholarshipType === 'nonScholarship';
  const documentTypes = isNonScholarship
    ? [...commonDocuments, { type: 'socioeconomic_support', label: 'Respaldos socioeconómicos (según corresponda)' }]
    : commonDocuments;

  useEffect(() => {
    let active = true;
    getApplications().then(result => {
      if (!active) return;
      const own = result.filter(item => item.scholarshipType === profile.scholarshipType);
      setApplications(own);
      setApplicationId(own[0]?.id || '');
    }).catch(error => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [profile?.scholarshipType]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      if (!applicationId) throw new Error('Primero crea una solicitud de préstamo.');
      if (!file) throw new Error('Selecciona un archivo PDF.');
      const result = await uploadDocument(file, type, applicationId);
      setMessage(`Documento recibido correctamente (${result.status}). Está pendiente de revisión.`);
      setFile(null);
      setFileInputKey(value => value + 1);
    } catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }

  return <div className="form-screen">
    <p className="micro">DOCUMENTACIÓN</p><h1>Mis documentos.</h1>
    <p className="secondary-text">{isNonScholarship
      ? 'Documentos para estudiantes sin beca socioeconómica.'
      : 'Documentos para estudiantes con beca socioeconómica vigente.'}</p>
    <p className="note">¿Tu condición cambió? <Link className="simple-link" to="/app/profile">Actualizar perfil</Link>.</p>
    {!applications.length && <p className="note">Para adjuntar los documentos, primero debes <Link className="simple-link" to="/app/new">crear una solicitud</Link>.</p>}
    <form className="simple-form mt-4" onSubmit={submit}>
      {applications.length > 0 && <label>Solicitud
        <select value={applicationId} onChange={event => setApplicationId(event.target.value)}>
          {applications.map(item => <option key={item.id} value={item.id}>{item.deviceType} · {item.id.slice(0, 8)}</option>)}
        </select>
      </label>}
      <label>Documento a adjuntar
        <select value={type} onChange={event => setType(event.target.value)}>
          {documentTypes.map(item => <option key={item.type} value={item.type}>{item.label}</option>)}
        </select>
      </label>
      <label>Archivo PDF
        <input type="file" accept=".pdf,application/pdf" key={`${type}-${fileInputKey}`} onChange={event => setFile(event.target.files?.[0] || null)} required />
      </label>
      {isNonScholarship && <p className="note">Los respaldos socioeconómicos que correspondan deben reunirse en un solo PDF.</p>}
      <button type="submit" className="primary-button" disabled={!applicationId || loading}>{loading ? 'Subiendo...' : 'Adjuntar documento'}</button>
    </form>
    {message && <p role="status" className="note">{message}</p>}
    <p className="note">Los archivos se guardan para su revisión. La validación automática de la boleta AVATAR está pendiente.</p>
  </div>;
}
