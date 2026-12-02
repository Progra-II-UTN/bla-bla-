import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PhotoCarousel from '../components/PhotoCarousel';
import '../styles/announcement.css';

const steps = [
  ['01', 'Consulta las instrucciones', 'Identifica los documentos según tu condición de beca.'],
  ['02', 'Prepara los formularios', 'Descarga las plantillas públicas y completa los documentos necesarios.'],
  ['03', 'Inicia sesión y presenta tu solicitud', 'Carga los archivos por separado y consulta el estado del proceso.']
];

export default function Home() {
  return (
    <div className="home-shell">
      <Header />
      <aside className="announcement-bar" aria-label="Convocatoria de préstamo de equipos">
        <div className="container-width announcement-content">
          <span className="announcement-label"><span className="announcement-marker" aria-hidden="true" />PERÍODO DE SOLICITUDES</span>
          <span className="announcement-dates">Del 20 de octubre al 13 de diciembre de 2026</span>
          <Link className="announcement-link" to="/how-it-works"><span className="announcement-info-icon" aria-hidden="true">i</span> Ver proceso</Link>
        </div>
      </aside>

      <main className="home-page">
        <section className="hero">
          <div className="container-width hero-content">
            <p className="micro">
              TECNOLOGÍA PARA AVANZAR · APOYO ACADÉMICO
            </p>

            <h1>
              Tu formación no debería detenerse por falta de tecnología.
            </h1>

            <p className="intro">
              Facilitamos el préstamo gratuito de dispositivos para
              estudiantes de la UTN. Priorizamos a quienes tienen beca
              y necesidades académicas comprobadas.
            </p>

            <div className="actions">
              <Link className="primary-button" to="/how-it-works">
                Consultar requisitos
              </Link>

              <Link className="simple-link" to="/login">
                Acceder al portal
              </Link>
            </div>
          </div>
        </section>

        <PhotoCarousel />

        <section className="container-width section">
          <p className="micro">EL PROCESO</p>

          <h2>Un apoyo, paso a paso.</h2>

          <div className="editorial-list">
            {steps.map(([number, title, description]) => (
              <div className="editorial-row" key={number}>
                <span className="number">{number}</span>

                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="container-width section notice">
          <p className="micro">ANTES DE SOLICITAR</p>

          <h2>
            Necesitarás matrícula vigente, correo institucional
            y al menos un garante.
          </h2>

          <Link to="/how-it-works" className="simple-link">
            Ver requisitos e instrucciones
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
