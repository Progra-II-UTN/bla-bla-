import { saveApplication, getApplications } from '../models/applicationModel.js';
import { validateApplication } from '../validators/applicationValidator.js';
import { SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';

export function listApplications(role, userId) {
  return getApplications(role, userId);
}

export function createApplication(userId, input, profile) {
  if (!SCHOLARSHIP_TYPES.includes(profile?.scholarshipType)) {
    throw Object.assign(new Error('Select your scholarship status in your profile.'), { status: 400 });
  }
  return saveApplication(userId, {
    ...validateApplication(input),
    scholarshipType: profile.scholarshipType
  });
}
