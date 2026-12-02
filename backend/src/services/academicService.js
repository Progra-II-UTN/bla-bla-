import { findAcademicRecord } from '../models/academicRecordModel.js';
import { matchesInstitutionalAccount, publicAcademicData } from '../validators/academicValidator.js';

export async function getMyAcademicRecord(email) {
  const record = await findAcademicRecord(email);
  return matchesInstitutionalAccount(record, email)
    ? { found: true, record: publicAcademicData(record) }
    : { found: false };
}
