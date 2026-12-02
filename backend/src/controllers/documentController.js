import { storeDocument } from '../services/documentService.js';

export async function upload(request, response, next) {
  try { response.status(201).json(await storeDocument(request.user.uid, request.file, request.body, request.profile)); }
  catch (error) { next(error); }
}
