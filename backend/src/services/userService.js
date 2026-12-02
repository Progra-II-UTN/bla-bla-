import { getUser, saveUser } from '../models/userModel.js';
import { getApplications } from '../models/applicationModel.js';
import { cleanText, SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';

async function lockedStatus(uid, profile) {
  if (profile.scholarshipLocked) return true;
  const applications = await getApplications('student', uid);
  return applications.some(application => application.status !== 'pending_documents');
}

export async function getProfile(uid) {
  const document = await getUser(uid);
  if (!document.exists) return null;
  const profile = document.data();
  if (profile.role !== 'student') return profile;
  return { ...profile, scholarshipLocked: await lockedStatus(uid, profile) };
}

export async function updateProfile(user, input = {}) {
  if (!user.email_verified) {
    throw Object.assign(new Error('Verify your email before completing your profile.'), { status: 403 });
  }
  const name = cleanText(input.name, 120);
  const studentNumber = cleanText(input.studentNumber, 25);
  if (!name) throw Object.assign(new Error('Enter your name.'), { status: 400 });

  const document = await getUser(user.uid);
  const current = document.exists ? document.data() : null;
  const staff = current && current.role !== 'student';
  const locked = current && !staff ? await lockedStatus(user.uid, current) : false;
  const scholarshipType = locked ? current.scholarshipType : input.scholarshipType;
  if (!staff && !SCHOLARSHIP_TYPES.includes(scholarshipType)) {
    throw Object.assign(new Error('Select your scholarship status.'), { status: 400 });
  }
  if (locked && input.scholarshipType && input.scholarshipType !== current.scholarshipType) {
    throw Object.assign(new Error('Your scholarship status cannot change after submitting an application.'), { status: 409 });
  }
  await saveUser(user.uid, {
    name,
    studentNumber,
    scholarshipType: staff ? undefined : scholarshipType,
    scholarshipLocked: locked
  });
  return getProfile(user.uid);
}
