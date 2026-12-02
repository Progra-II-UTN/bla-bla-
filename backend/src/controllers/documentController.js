import { storeDocument, listDocuments, openDocument } from '../services/documentService.js';

export async function upload(request, response, next) {
  try { response.status(201).json(await storeDocument(request.user.uid, request.file, request.body, request.profile)); }
  catch (error) { next(error); }
}

export async function list(request, response, next) {
  try { response.json(await listDocuments(request.query.applicationId, request.user.uid, request.profile.role)); }
  catch (error) { next(error); }
}

export async function open(request, response, next) {
  try {
    const { stream, fileName } = await openDocument(request.params.id, request.user.uid, request.profile.role);
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    stream.on('error', next);
    stream.pipe(response);
  } catch (error) { next(error); }
}
