import { storeDocument } from '../services/documentService.js';
import { listOwnDocumentStatuses } from '../models/documentModel.js';

export async function upload(request, response, next) {
  try { response.status(201).json(await storeDocument(request.user.uid, request.file, request.body, request.profile)); }
  catch (error) { next(error); }
}

export async function listOwn(request, response, next) {
  try { response.json(await listOwnDocumentStatuses(request.user.uid)); }
  catch (error) { next(error); }
}
