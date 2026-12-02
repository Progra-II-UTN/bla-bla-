import { db, serverTimestamp } from '../config/firebase.js';

export function getUser(uid) {
  return db.collection('users').doc(uid).get();
}

export async function saveUser(uid, data) {
  const reference = db.collection('users').doc(uid);
  const document = await reference.get();
  const allowed = { name: data.name, studentNumber: data.studentNumber };
  if (data.scholarshipType) allowed.scholarshipType = data.scholarshipType;
  if (!document.exists) {
    Object.assign(allowed, { role: 'student', active: true, createdAt: serverTimestamp() });
  }
  await reference.set(allowed, { merge: true });
  return (await reference.get()).data();
}
