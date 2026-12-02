import { readFile } from 'node:fs/promises';
import { readJson } from '../config/r2.js';

export async function findAcademicRecord(email) {
  const source = process.env.ACADEMIC_DATA_SOURCE || 'local';
  const records = source === 'r2'
    ? await readJson(process.env.ACADEMIC_JSON_KEY || 'simulation/academic-records.json')
    : JSON.parse(await readFile(new URL('../../sample-data/academic-records.json', import.meta.url), 'utf8'));
  if (!Array.isArray(records)) throw new Error('Academic source must be a JSON array.');
  return records.find(record => record.email?.toLowerCase() === email.toLowerCase()) || null;
}
