import { db, serverTimestamp } from '../config/firebase.js';

const collection = db.collection('applications');

export async function saveApplication(userId, input) {
  const reference = collection.doc();
  const profile = db.collection('users').doc(userId);
  await db.runTransaction(async transaction => {
    const user = await transaction.get(profile);
    if (!user.exists || !user.data().active || user.data().role !== 'student') {
      throw Object.assign(new Error('Your student profile is not available.'), { status: 403 });
    }
    if (user.data().scholarshipType !== input.scholarshipType) {
      throw Object.assign(new Error('Your scholarship status has changed. Reload your profile.'), { status: 409 });
    }
    transaction.create(reference, {
      userId,
      applicantName: user.data().name || '',
      studentNumber: user.data().studentNumber || '',
      ...input,
      status: 'pending_documents',
      createdAt: serverTimestamp()
    });
  });
  return { id: reference.id, status: 'pending_documents' };
}

export async function submitApplication(userId, applicationId) {
  const reference = collection.doc(applicationId);
  const profileRef = db.collection('users').doc(userId);
  const documents = db.collection('documents').where('applicationId', '==', applicationId);

  return db.runTransaction(async transaction => {
    const application = await transaction.get(reference);
    const user = await transaction.get(profileRef);
    if (!application.exists || application.data().userId !== userId) {
      throw Object.assign(new Error('Application not found.'), { status: 404 });
    }
    if (application.data().status !== 'pending_documents') {
      throw Object.assign(new Error('This application has already been submitted.'), { status: 409 });
    }
    if (!user.exists || !user.data().active || user.data().scholarshipType !== application.data().scholarshipType) {
      throw Object.assign(new Error('Your scholarship status must match this application.'), { status: 409 });
    }

    const uploaded = await transaction.get(documents);
    const provided = new Set(uploaded.docs.map(document => document.data().type));
    const required = ['enrollment', 'application', 'student_identification', 'guarantor', 'guarantor_identification'];
    if (application.data().scholarshipType === 'nonScholarship') required.push('socioeconomic_support');
    if (required.some(type => !provided.has(type))) {
      throw Object.assign(new Error('Upload all required PDF documents before submitting.'), { status: 400 });
    }

    transaction.update(reference, { status: 'pending_review', submittedAt: serverTimestamp() });
    transaction.update(profileRef, { scholarshipLocked: true });
    return { id: applicationId, status: 'pending_review' };
  });
}

export async function getApplications(role, userId) {
  const query = role === 'student' ? collection.where('userId', '==', userId) : collection;
  const result = await query.get();
  return result.docs.map(document => ({ id: document.id, ...document.data() }));
}

export function getApplication(id) {
  return collection.doc(id).get();
}
