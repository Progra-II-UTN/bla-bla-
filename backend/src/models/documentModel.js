import { db, serverTimestamp } from '../config/firebase.js';

export async function saveDocument(data) {
  const reference = await db.collection('documents').add({ ...data, createdAt: serverTimestamp() });
  return { id: reference.id, status: data.status };
}

// Only expose the authenticated student's document metadata, never R2 keys.
export async function listOwnDocumentStatuses(userId) {
  const result = await db.collection('documents').where('userId', '==', userId).get();
  return result.docs.map(document => {
    const { applicationId, type, status, createdAt } = document.data();
    return { id: document.id, applicationId, type, status, createdAt: createdAt?.toMillis?.() ?? null };
  });
}
