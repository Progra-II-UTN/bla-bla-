import { db, serverTimestamp } from '../config/firebase.js';

export async function saveDocument(data) {
  const reference = await db.collection('documents').add({ ...data, createdAt: serverTimestamp() });
  return { id: reference.id, status: data.status };
}
