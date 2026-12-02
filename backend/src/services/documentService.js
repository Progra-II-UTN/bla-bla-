import { randomUUID } from 'node:crypto';
import { uploadFile } from '../config/r2.js';
import { saveDocument } from '../models/documentModel.js';
import { getApplication } from '../models/applicationModel.js';
import { DOCUMENT_TYPES, SCHOLARSHIP_TYPES, isPdf } from '../validators/inputValidator.js';

export async function storeDocument(userId, file, body = {}, profile = {}) {
  if (!SCHOLARSHIP_TYPES.includes(profile.scholarshipType)) {
    throw Object.assign(new Error('Select your scholarship status in your profile.'), { status: 400 });
  }
  if (!DOCUMENT_TYPES.includes(body.type)) {
    throw Object.assign(new Error('Invalid document type.'), { status: 400 });
  }
  if (body.type === 'socioeconomic_support' && profile.scholarshipType !== 'nonScholarship') {
    throw Object.assign(new Error('This document is only for students without a scholarship.'), { status: 400 });
  }
  if (!file || !isPdf(file.buffer)) {
    throw Object.assign(new Error('A valid PDF file is required.'), { status: 400 });
  }
  const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
  if (!applicationId) {
    throw Object.assign(new Error('Select a loan application before uploading documents.'), { status: 400 });
  }
  const application = await getApplication(applicationId);
  if (!application.exists || application.data().userId !== userId) {
    throw Object.assign(new Error('Application not found.'), { status: 404 });
  }
  if (application.data().scholarshipType !== profile.scholarshipType) {
    throw Object.assign(new Error('Your scholarship status does not match this application.'), { status: 400 });
  }
  const key = `private/${userId}/${body.type}/${randomUUID()}.pdf`;
  await uploadFile(key, file.buffer, 'application/pdf');
  return saveDocument({ userId, type: body.type, key, applicationId, status: 'pending_review' });
}
