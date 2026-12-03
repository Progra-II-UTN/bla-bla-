export const requiredDocuments = [
  ['enrollment', 'Boleta de matrícula'],
  ['application', 'Formulario de solicitud de préstamo'],
  ['student_identification', 'Identificación del estudiante'],
  ['guarantor', 'Compromiso de la persona garante'],
  ['guarantor_identification', 'Identificación de la persona garante']
];
const bad = new Set(['invalid', 'validation_failed', 'rejected', 'correction_required', 'requires_correction']);
const received = new Set(['pending_review', 'received', 'accepted', 'approved', 'valid']);
export function timestamp(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Date.parse(value) || 0;
  return (value?._seconds ?? value?.seconds ?? 0) * 1000 + (value?._nanoseconds ?? value?.nanoseconds ?? 0) / 1e6;
}
export function latestApplication(applications) {
  return [...applications].sort((a,b) => timestamp(b.createdAt)-timestamp(a.createdAt) || String(b.id).localeCompare(String(a.id)))[0];
}
export function documentProgress(application, documents) {
  const newest = new Map();
  for (const doc of documents.filter(d=>d.applicationId===application.id).sort((a,b)=>timestamp(a.createdAt)-timestamp(b.createdAt))) newest.set(doc.type,doc);
  const rows = requiredDocuments.map(([type,label])=> {
    const status = newest.get(type)?.status;
    return {type,label,state:bad.has(status)?'incorrect':received.has(status)?'received':'missing'};
  });
  return {rows, total:rows.length, count:rows.filter(r=>r.state==='received').length};
}
const view = (title,description,action='Consultar solicitud',path='/app/applications',tone='neutral')=>({title,description,action,path,tone});
export function summarize(applications, documents) {
  const app=latestApplication(applications);
  if(!app) return view('Aún no tienes una solicitud','Inicia tu trámite y adjunta la documentación requerida.','Presentar solicitud','/app/new');
  if(app.status==='pending_documents' || app.status==='draft') {
    const progress=documentProgress(app,documents);
    const incorrect=progress.rows.filter(d=>d.state==='incorrect');
    const missing=progress.rows.filter(d=>d.state==='missing');
    const info=incorrect.length ? view('Tienes documentos por corregir','Revisa los archivos señalados y adjunta una versión correcta.','Corregir documentos','/app/documents','attention') : missing.length ? view('Completa tu solicitud',`Te ${missing.length===1?'falta':'faltan'} ${missing.length} de los ${progress.total} documentos requeridos. No se ha enviado a revisión.`, 'Continuar solicitud','/app/documents','attention') : view('Documentación adjunta','Los documentos fueron recibidos. Aún no consta el envío formal de tu solicitud ni su aprobación.','Consultar documentación','/app/documents');
    return {...info,progress, optionalSupport:app.scholarshipType==='nonScholarship'};
  }
  const states={
    pending_review:view('Recibimos tu solicitud','Tu documentación está pendiente de revisión.'),
    in_review:view('Estamos revisando tu solicitud','No necesitas realizar ninguna acción por ahora.'),
    correction_required:view('Necesitamos que corrijas tu documentación','Consulta las observaciones y presenta los documentos solicitados.','Revisar documentos','/app/documents','attention'),
    rejected:view('Tu solicitud no fue aprobada','Consulta los detalles de tu trámite.','Consultar solicitud','/app/applications','danger'),
    approved:view('Tu solicitud fue aprobada','Estamos gestionando la asignación de un dispositivo.','Consultar solicitud','/app/applications','positive')
  };
  return states[app.status] || view('Consulta tu solicitud','Puedes consultar los detalles de tu trámite.');
}
