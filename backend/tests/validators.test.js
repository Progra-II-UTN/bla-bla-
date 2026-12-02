import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isInstitutionalEmail, isPdf } from '../src/validators/inputValidator.js';
import { validateApplication } from '../src/validators/applicationValidator.js';
import { matchesInstitutionalAccount } from '../src/validators/academicValidator.js';

test('Accepts UTN student email', () => {
  assert.equal(isInstitutionalEmail('student@est.utn.ac.cr'), true);
  assert.equal(isInstitutionalEmail('student@gmail.com'), false);
});

test('Checks PDF signature', () => {
  assert.equal(isPdf(Buffer.from('%PDF-1.7 sample')), true);
  assert.equal(isPdf(Buffer.from('invalid')), false);
});

test('Requires guarantor and justification', () => {
  assert.throws(() => validateApplication({ deviceType: 'Laptop', justification: 'Short' }));
  assert.equal(validateApplication({
    deviceType: 'Laptop', justification: 'I need a computer for programming classes.',
    guarantor: { name: 'Demo Guarantor', identification: '000000000' }
  }).deviceType, 'Laptop');
});

test('Academic comparison uses verified account email', () => {
  assert.equal(matchesInstitutionalAccount({email:'student@est.utn.ac.cr'}, 'student@est.utn.ac.cr'), true);
  assert.equal(matchesInstitutionalAccount({email:'other@est.utn.ac.cr'}, 'student@est.utn.ac.cr'), false);
});

import { DOCUMENT_TYPES, SCHOLARSHIP_TYPES } from '../src/validators/inputValidator.js';

test('Separates socioeconomic document from common loan documents', () => {
  assert.equal(DOCUMENT_TYPES.includes('student_identification'), true);
  assert.equal(DOCUMENT_TYPES.includes('guarantor'), true);
  assert.equal(DOCUMENT_TYPES.includes('guarantor_identification'), false);
  assert.equal(DOCUMENT_TYPES.includes('socioeconomic_support'), true);
  assert.deepEqual(SCHOLARSHIP_TYPES, ['scholarship', 'nonScholarship']);
});
