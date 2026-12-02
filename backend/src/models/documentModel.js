import { db, serverTimestamp } from '../config/firebase.js';

const collection = db.collection('documents');

export async function saveDocument(data) {
  const reference = await collection.add({ ...data, createdAt: serverTimestamp() });
  return { id: reference.id, status: data.status };
}

export async function getDocuments(applicationId) {
  const documents = await collection.where('applicationId', '==', applicationId).get();
  return documents.docs.map(document => ({ id: document.id, ...document.data() }));
}

export function getDocument(id) {
  return collection.doc(id).get();
}
