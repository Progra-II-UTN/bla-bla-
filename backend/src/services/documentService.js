import { randomUUID } from 'node:crypto';
import admin from 'firebase-admin';
import { db, serverTimestamp } from '../config/firebase.js';
import { uploadFile, readFileStream } from '../config/r2.js';
import { saveDocument, getDocuments, getDocument } from '../models/documentModel.js';
import { getApplication } from '../models/applicationModel.js';
import { DOCUMENT_TYPES, SCHOLARSHIP_TYPES, isPdf } from '../validators/inputValidator.js';

function fail(message, status) {
  return Object.assign(new Error(message), { status });
}

function canView(application, userId, role) {
  return application.userId === userId || ['supervisor', 'administrator'].includes(role);
}

export async function storeDocument(userId, file, body = {}, profile = {}) {
  if (!SCHOLARSHIP_TYPES.includes(profile.scholarshipType)) throw fail('Select your scholarship status in your profile.', 400);
  if (!DOCUMENT_TYPES.includes(body.type)) throw fail('Invalid document type.', 400);
  if (!file || !isPdf(file.buffer)) throw fail('A valid PDF file is required.', 400);

  const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
  if (!applicationId) throw fail('Select a loan application before uploading documents.', 400);
  const application = await getApplication(applicationId);
  if (!application.exists || application.data().userId !== userId) throw fail('Application not found.', 404);
  const isDraft = application.data().status === 'pending_documents';
  const canCorrect = application.data().status === 'pending_review' &&
    (application.data().correctionTypes || []).includes(body.type);
  if (!isDraft && !canCorrect) throw fail('Document changes require authorization from the supervisor.', 409);
  if (application.data().scholarshipType !== profile.scholarshipType) throw fail('Your scholarship status does not match this application.', 409);
  if (body.type === 'socioeconomic_support' && application.data().scholarshipType !== 'nonScholarship') {
    throw fail('This document is only for students without a scholarship.', 400);
  }

  const key = `private/students/${userId}/${applicationId}/${body.type}/${randomUUID()}.pdf`;
  await uploadFile(key, file.buffer, 'application/pdf');
  const info = {
    userId, type: body.type, key, applicationId,
    fileName: typeof file.originalname === 'string' ? file.originalname.slice(0, 150) : 'documento.pdf',
    status: 'pending_review'
  };
  if (!canCorrect) return saveDocument(info);

  const applicationRef = db.collection('applications').doc(applicationId);
  const documentRef = db.collection('documents').doc();
  await db.runTransaction(async transaction => {
    const current = await transaction.get(applicationRef);
    if (!current.exists || current.data().status !== 'pending_review' ||
      !(current.data().correctionTypes || []).includes(body.type)) {
      throw fail('The permission to correct this document is no longer available.', 409);
    }
    transaction.create(documentRef, { ...info, createdAt: serverTimestamp() });
    transaction.update(applicationRef, {
      correctionTypes: admin.firestore.FieldValue.arrayRemove(body.type),
      updatedAt: serverTimestamp()
    });
  });
  return { id: documentRef.id, status: 'pending_review' };
}

export async function listDocuments(applicationId, userId, role) {
  if (typeof applicationId !== 'string' || !applicationId.trim()) throw fail('Select an application.', 400);
  const application = await getApplication(applicationId);
  if (!application.exists || !canView(application.data(), userId, role)) throw fail('Application not found.', 404);
  const documents = await getDocuments(applicationId);
  return documents.map(({ id, type, fileName, status, createdAt }) => ({ id, type, fileName, status, createdAt }));
}

export async function openDocument(documentId, userId, role) {
  const document = await getDocument(documentId);
  if (!document.exists) throw fail('Document not found.', 404);
  const record = document.data();
  const application = await getApplication(record.applicationId);
  if (!application.exists || !canView(application.data(), userId, role)) throw fail('Document not found.', 404);
  return { stream: await readFileStream(record.key), fileName: record.fileName || 'documento.pdf' };
}
