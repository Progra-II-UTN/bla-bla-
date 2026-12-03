import { randomUUID } from 'node:crypto';
import admin from 'firebase-admin';
import { db, serverTimestamp } from '../config/firebase.js';
import { uploadFile, readFileStream } from '../config/r2.js';
import { getDocuments, getDocument } from '../models/documentModel.js';
import { getApplication } from '../models/applicationModel.js';
import { DOCUMENT_TYPES, SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';
import { academicContext } from './academicContext.js';
import { assertPdfFile, validateDocument } from './pdfValidationService.js';

const fail=(message,status)=>Object.assign(new Error(message),{status});
const canView=(application,userId,role)=>application.userId===userId||['supervisor','administrator'].includes(role);
export async function storeDocument(user,file,body={},profile={}){
  const userId=user.uid;
  if(!SCHOLARSHIP_TYPES.includes(profile.scholarshipType))throw fail('Selecciona tu condición de beca en el perfil.',400);
  if(!DOCUMENT_TYPES.includes(body.type))throw fail('Tipo de documento no válido.',400);
  const applicationId=typeof body.applicationId==='string'?body.applicationId.trim():'';
  if(!applicationId)throw fail('Selecciona una solicitud antes de adjuntar documentos.',400);
  const snapshot=await getApplication(applicationId);
  if(!snapshot.exists||snapshot.data().userId!==userId)throw fail('Solicitud no encontrada.',404);
  const application=snapshot.data();
  const isDraft=application.status==='pending_documents';
  const canCorrect=application.status==='pending_review'&&(application.correctionTypes||[]).includes(body.type);
  if(!isDraft&&!canCorrect)throw fail('La modificación requiere autorización del supervisor.',409);
  if(application.scholarshipType!==profile.scholarshipType)throw fail('La condición de beca no coincide con esta solicitud.',409);
  if(body.type==='socioeconomic_support'&&application.scholarshipType!=='nonScholarship')throw fail('Este documento corresponde a estudiantes sin beca.',400);
  assertPdfFile(file);
  const context=await academicContext(user,application.scholarshipType,application.periodId,canCorrect);
  const validation=await validateDocument(file,body.type,context,application.scholarshipType);
  const key=`private/students/${userId}/${applicationId}/${body.type}/${randomUUID()}.pdf`;
  await uploadFile(key,file.buffer,'application/pdf');
  const info={userId,type:body.type,key,applicationId,fileName:String(file.originalname||'documento.pdf').replace(/\.pdf$/i,'').slice(0,146)+'.pdf',status:'pending_review',validation,periodId:context.period.id};
  const applicationRef=db.collection('applications').doc(applicationId);
  const documentRef=db.collection('documents').doc();
  await db.runTransaction(async tx=>{
    const current=await tx.get(applicationRef);
    if(!current.exists||current.data().userId!==userId||current.data().scholarshipType!==application.scholarshipType||current.data().periodId&&current.data().periodId!==context.period.id)throw fail('La solicitud cambió. Actualiza la página.',409);
    const a=current.data();
    if(isDraft?a.status!=='pending_documents':a.status!=='pending_review'||!(a.correctionTypes||[]).includes(body.type))throw fail('La autorización para modificar este documento ya no está disponible.',409);
    tx.create(documentRef,{...info,createdAt:serverTimestamp()});
    const update={periodId:context.period.id,academicTerm:context.period.academicTerm,updatedAt:serverTimestamp()};
    if(canCorrect)update.correctionTypes=admin.firestore.FieldValue.arrayRemove(body.type);
    tx.update(applicationRef,update);
  });
  return {id:documentRef.id,status:info.status,validation};
}
export async function listDocuments(applicationId,userId,role){
  if(typeof applicationId!=='string'||!applicationId.trim())throw fail('Selecciona una solicitud.',400);
  const application=await getApplication(applicationId);
  if(!application.exists||!canView(application.data(),userId,role))throw fail('Solicitud no encontrada.',404);
  const documents=await getDocuments(applicationId);
  return documents.map(({id,type,fileName,status,createdAt,validation,periodId})=>({id,type,fileName,status,createdAt:createdAt?.toMillis?.()??null,validation:validation||null,periodId:periodId||null}));
}
export async function openDocument(documentId,userId,role){
  const document=await getDocument(documentId);
  if(!document.exists)throw fail('Documento no encontrado.',404);
  const record=document.data();const application=await getApplication(record.applicationId);
  if(!application.exists||!canView(application.data(),userId,role))throw fail('Documento no encontrado.',404);
  return {stream:await readFileStream(record.key),fileName:record.fileName||'documento.pdf'};
}
