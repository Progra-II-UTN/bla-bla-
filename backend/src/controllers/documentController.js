import { academicContext } from '../services/academicContext.js';
import { getPendingRejections, rememberSafely } from '../models/documentRejectionModel.js';
import { inspectDocument, validateInspectedDocument, requiresAcademicValidation } from '../services/pdfValidationService.js';
import { DOCUMENT_TYPES, SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';
import { pipeline } from 'node:stream/promises';
import { storeDocument, listDocuments, openDocument } from '../services/documentService.js';
import { listOwnDocumentStatuses } from '../models/documentModel.js';
export async function upload(request,response,next){
  try{response.status(201).json(await storeDocument(request.user,request.file,request.body,request.profile));}catch(error){next(error);}
}
export async function listOwn(request,response,next){
  try{
    if(request.query.applicationId)return response.json(await listDocuments(request.query.applicationId,request.user.uid,request.profile.role));
    if(request.profile.role!=='student')return response.status(400).json({message:'Selecciona una solicitud.'});
    response.json(await listOwnDocumentStatuses(request.user.uid));
  }catch(error){next(error);}
}
export async function open(request,response,next){
  try{const {stream}=await openDocument(request.params.id,request.user.uid,request.profile.role);response.set({'Content-Type':'application/pdf','Content-Disposition':'inline; filename="documento.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});await pipeline(stream,response);}catch(error){if(response.headersSent)response.destroy();else next(error);}
}

// A first upload must be recognized before creating a draft and checking eligibility.
export async function preflight(request,response,next){
  try{
    if(!DOCUMENT_TYPES.includes(request.body.type))return response.status(400).json({message:'Tipo de documento no válido.'});
    if(!SCHOLARSHIP_TYPES.includes(request.profile.scholarshipType))return response.status(400).json({message:'Selecciona tu condición de beca en el perfil.'});
    const inspected=await inspectDocument(request.file,request.body.type,request.profile.scholarshipType);
    if(request.body.type==='socioeconomic_support'&&request.profile.scholarshipType!=='nonScholarship')return response.status(400).json({message:'Este documento corresponde a estudiantes sin beca.'});
    const context=requiresAcademicValidation(request.body.type)?await academicContext(request.user,request.profile.scholarshipType):undefined;
    validateInspectedDocument(inspected,context);
    response.json({recognized:true});
  }catch(error){await rememberSafely(request.user.uid,null,request.body?.type,error);next(error);}
}

export async function pendingObservations(request,response,next){
  try{response.json(await getPendingRejections(request.user.uid));}catch(error){next(error);}
}
