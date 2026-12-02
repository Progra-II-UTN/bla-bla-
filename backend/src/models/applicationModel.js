import { db, serverTimestamp } from '../config/firebase.js';

const collection = db.collection('applications');

export async function saveApplication(userId, input) {
  const reference = await collection.add({
    userId,
    ...input,
    status: 'pending_documents',
    createdAt: serverTimestamp()
  });
  return { id: reference.id, status: 'pending_documents' };
}

export async function getApplications(role, userId) {
  const query = role === 'student' ? collection.where('userId', '==', userId) : collection;
  const result = await query.get();
  return result.docs.map(document => ({ id: document.id, ...document.data() }));
}

export function getApplication(id) {
  return collection.doc(id).get();
}
