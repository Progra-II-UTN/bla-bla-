import { getUser, saveUser } from '../models/userModel.js';
import { cleanText, SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';

export async function getProfile(uid) {
  const document = await getUser(uid);
  return document.exists ? document.data() : null;
}

export async function updateProfile(user, input = {}) {
  if (!user.email_verified) {
    throw Object.assign(new Error('Verify your email before completing your profile.'), { status: 403 });
  }
  const name = cleanText(input.name, 120);
  const studentNumber = cleanText(input.studentNumber, 25);
  if (!name) throw Object.assign(new Error('Enter your name.'), { status: 400 });

  const document = await getUser(user.uid);
  const staff = document.exists && document.data().role !== 'student';
  if (!staff && !SCHOLARSHIP_TYPES.includes(input.scholarshipType)) {
    throw Object.assign(new Error('Select your scholarship status.'), { status: 400 });
  }
  return saveUser(user.uid, {
    name,
    studentNumber,
    scholarshipType: SCHOLARSHIP_TYPES.includes(input.scholarshipType) ? input.scholarshipType : undefined
  });
}
