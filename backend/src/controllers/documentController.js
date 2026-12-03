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
