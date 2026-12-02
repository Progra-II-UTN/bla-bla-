import { db, serverTimestamp } from '../config/firebase.js';

export function getUser(uid) {
  return db.collection('users').doc(uid).get();
}

export async function saveUser(uid, data) {
  const reference = db.collection('users').doc(uid);
  await db.runTransaction(async transaction => {
    const document = await transaction.get(reference);
    const current = document.exists ? document.data() : null;
    if (current?.scholarshipLocked && data.scholarshipType && data.scholarshipType !== current.scholarshipType) {
      throw Object.assign(new Error('Your scholarship status cannot change after submitting an application.'), { status: 409 });
    }
    const allowed = { name: data.name, studentNumber: data.studentNumber };
    if (data.scholarshipType) allowed.scholarshipType = data.scholarshipType;
    if (data.scholarshipLocked) allowed.scholarshipLocked = true;
    if (!document.exists) {
      Object.assign(allowed, { role: 'student', active: true, createdAt: serverTimestamp() });
    }
    transaction.set(reference, allowed, { merge: true });
  });
  return (await reference.get()).data();
}
