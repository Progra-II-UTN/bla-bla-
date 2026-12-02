import { saveApplication, getApplications, submitApplication } from '../models/applicationModel.js';
import { SCHOLARSHIP_TYPES } from '../validators/inputValidator.js';

export function listApplications(role, userId) {
  return getApplications(role, userId);
}

export function createApplication(userId, _input, profile) {
  if (!SCHOLARSHIP_TYPES.includes(profile?.scholarshipType)) {
    throw Object.assign(new Error('Select your scholarship status in your profile.'), { status: 400 });
  }
  return saveApplication(userId, { scholarshipType: profile.scholarshipType });
}

export function submitLoanApplication(userId, applicationId) {
  return submitApplication(userId, applicationId);
}
