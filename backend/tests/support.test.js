import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSupportTicket, validateSupportMessage, checkSupportImage } from '../src/validators/supportValidator.js';

test('A general support report has a category, subject and description', () => {
  assert.deepEqual(validateSupportTicket({ category: 'other', subject: 'Consulta general', description: 'Necesito información sobre un problema.' }), {
    category: 'other', subject: 'Consulta general', description: 'Necesito información sobre un problema.'
  });
});

test('Rejects reports with insufficient content', () => {
  assert.throws(() => validateSupportTicket({ category: 'other', subject: 'No', description: 'Breve' }));
  assert.throws(() => validateSupportTicket({ category: 'invalid', subject: 'Asunto correcto', description: 'Descripción suficientemente larga.' }));
});

test('Messages require text or an attachment', () => {
  assert.throws(() => validateSupportMessage({ text: '  ' }));
  assert.equal(validateSupportMessage({ text: '' }, true), '');
  assert.equal(validateSupportMessage({ text: 'Consulta' }), 'Consulta');
});

test('Accepts PNG and JPEG signatures, not disguised files', () => {
  assert.equal(checkSupportImage({ buffer: Buffer.from([137,80,78,71,13,10,26,10,0]) }).type, 'image/png');
  assert.equal(checkSupportImage({ buffer: Buffer.from([255,216,255,0]) }).type, 'image/jpeg');
  assert.throws(() => checkSupportImage({ buffer: Buffer.from('%PDF-1.7'), mimetype: 'image/png' }));
});
