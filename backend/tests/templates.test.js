import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTemplatePath, getTemplateFileName } from '../src/services/templateService.js';

test('Allows only published public template paths', () => {
  assert.equal(getTemplatePath('scholarship'), 'public/templates/scholarship-application.pdf');
  assert.equal(getTemplatePath('non-scholarship'), 'public/templates/non-scholarship-application.pdf');
  assert.equal(getTemplateFileName('guarantor'), 'guarantor-commitment.pdf');
  assert.equal(getTemplatePath('avatar'), 'public/templates/Guía-AVATAR.pdf');
  assert.equal(getTemplatePath('socioeconomic'), 'public/templates/socioeconomic-supporting-documents.pdf');
  assert.equal(getTemplateFileName('socioeconomic'), 'socioeconomic-supporting-documents.pdf');
});

test('Rejects arbitrary object keys', () => {
  assert.throws(() => getTemplatePath('../private/academic-records.json'), { status: 404 });
});
