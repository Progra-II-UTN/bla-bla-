import { findAcademicRecord, getAcademicConfiguration, academicUnavailable } from '../models/academicRecordModel.js';
import { todayCR, issue, validationError } from '../validators/academicDocumentRules.js';

export async function academicContext(user, scholarshipType, periodId, allowClosed = false) {
  const today = todayCR();
  const [record, { catalog, calendar }] = await Promise.all([findAcademicRecord(user.email || '', user.uid), getAcademicConfiguration()]);
  const period = periodId ? calendar.periods.find(p => p.id === periodId) : calendar.periods.find(p => p.opensOn <= today && today <= p.closesOn);
  if (!period) throw validationError([issue('period','period_closed','No hay un período de solicitudes abierto o la convocatoria ya no está disponible.')],409);
  if (!allowClosed && (today < period.opensOn || today > period.closesOn)) throw validationError([issue('period','period_closed','El período de solicitudes ha finalizado o aún no ha iniciado.')],409);
  const academicTerm = calendar.academicTerms.find(t => t.id === period.academicTerm);
  if (!academicTerm || period.opensOn < academicTerm.startsOn || period.closesOn > academicTerm.endsOn) throw academicUnavailable();
  if (!record) throw validationError([issue('record','record_missing','No se encontró un registro académico autorizado asociado a tu correo institucional.')]);
  const issues=[];
  if (record.status !== 'active') issues.push(issue('record','student_inactive','Tu registro académico no se encuentra activo. Contacta a la administración para aclarar tu situación.'));
  const history = record.enrollmentHistory || [];
  const enrolled = record.term === period.academicTerm ? record : history.find(h => h.term === period.academicTerm);
  const selected = enrolled ? {...record,...enrolled} : record;
  if (!enrolled || selected.enrollment?.term !== period.academicTerm || selected.enrollment?.status !== 'active') issues.push(issue('enrollment','enrollment_not_current','No se encontró una matrícula activa para el cuatrimestre de esta convocatoria.'));
  if (!allowClosed && (today < academicTerm.startsOn || today > academicTerm.endsOn)) issues.push(issue('enrollment','academic_term_closed','El cuatrimestre de la convocatoria no se encuentra vigente.'));
  const program = catalog.programs.find(p => p.code === selected.programCode);
  const plan = program?.plans.find(p => p.code === selected.plan && p.academicDegree === selected.academicDegree && p.levels.includes(selected.academicLevel));
  if (!plan) throw academicUnavailable();
  if (enrolled) {
    const courses = program.plans.flatMap(p => [...p.courses, ...(p.electives || []).flatMap(e => e.options)]);
    if (!Array.isArray(selected.enrollment?.courseDetails) || selected.enrollment.courseDetails.some(c => !courses.some(x => x.code === c.code && x.credits === c.credits))) throw academicUnavailable();
  }
  if (enrolled && selected.enrollment?.status === 'active') {
    const hasScholarship = selected.scholarship?.recipient === true && selected.scholarship.status === 'active' && selected.scholarship.term === period.academicTerm;
    if ((hasScholarship ? 'scholarship' : 'nonScholarship') !== scholarshipType) issues.push(issue('scholarship','scholarship_mismatch','La condición de beca de tu solicitud no coincide con el registro vigente. Revisa tu perfil o solicita asistencia.'));
  }
  if (issues.length) throw validationError(issues);
  return { record:selected, period, academicTerm, today };
}
