import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { uploadFile } from '../src/config/r2.js';

const content = await readFile(new URL('../sample-data/academic-records.json', import.meta.url));
JSON.parse(content.toString());
const key = process.env.ACADEMIC_JSON_KEY || 'simulation/academic-records.json';
await uploadFile(key, content, 'application/json');
console.log(`Uploaded academic data: ${key}`);
