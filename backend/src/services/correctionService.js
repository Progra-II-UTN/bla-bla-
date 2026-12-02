import admin from 'firebase-admin';
import { db, serverTimestamp } from '../config/firebase.js';
import { getApplication } from '../models/applicationModel.js';
import { DOCUMENT_TYPES } from '../validators/inputValidator.js';

export async function changeCorrection(applicationId, type, enabled) {
  if (!DOCUMENT_TYPES.includes(type) || typeof enabled !== 'boolean') {
    throw Object.assign(new Error('Invalid document correction.'), { status: 400 });
  }
  const reference = db.collection('applications').doc(applicationId);
  const snapshot = await getApplication(applicationId);
  if (!snapshot.exists) throw Object.assign(new Error('Application not found.'), { status: 404 });
  if (snapshot.data().status !== 'pending_review') {
    throw Object.assign(new Error('Corrections are only available while the request is under review.'), { status: 409 });
  }
  if (type === 'socioeconomic_support' && snapshot.data().scholarshipType !== 'nonScholarship') {
    throw Object.assign(new Error('Document not applicable.'), { status: 400 });
  }
  await reference.update({
    correctionTypes: enabled
      ? admin.firestore.FieldValue.arrayUnion(type)
      : admin.firestore.FieldValue.arrayRemove(type),
    updatedAt: serverTimestamp()
  });
  return { type, enabled };
}
