import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { uploadFile } from '../src/config/r2.js';
import { getTemplatePath } from '../src/services/templateService.js';

const [type, filePath] = process.argv.slice(2);
if (!type || !filePath) throw new Error('Usage: node scripts/uploadTemplates.js scholarship|non-scholarship|guarantor /path/to/template.pdf');
const key = getTemplatePath(type);
const content = await readFile(filePath);
if (content.subarray(0, 5).toString() !== '%PDF-') throw new Error('Select a PDF document.');
await uploadFile(key, content, 'application/pdf');
console.log(`Template published: ${key}`);
