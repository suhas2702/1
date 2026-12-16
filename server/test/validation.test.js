import test from 'node:test';
import assert from 'node:assert/strict';
import { reportRange, validateReading } from '../src/validation.js';

const today = new Date().toISOString().slice(0, 10);
test('requires a glucose value and enforces whole numbers and range', () => {
  assert.equal(validateReading({ date: today, slot: 'After lunch', value: '' }), 'Please enter a glucose value.');
  assert.equal(validateReading({ date: today, slot: 'After lunch', value: 39 }), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateReading({ date: today, slot: 'After lunch', value: 80.5 }), 'Value must be between 40 and 600 mg/dl.');
});
test('rejects future dates and unknown slots', () => {
  const future = new Date(Date.now() + 86400000).toISOString().slice(0,10);
  assert.equal(validateReading({ date: future, slot: 'After lunch', value: 100 }), 'Date cannot be in the future.');
  assert.equal(validateReading({ date: '2026-02-31', slot: 'After lunch', value: 100 }), 'Please enter a valid date.');
  assert.equal(validateReading({ date: today, slot: 'Bedtime', value: 100 }), 'Please select a valid time slot.');
});
test('computes report date ranges', () => {
  assert.deepEqual(reportRange('daily', '2026-10-15'), { start: '2026-10-15', end: '2026-10-15' });
  assert.deepEqual(reportRange('mtd', '2026-10-15'), { start: '2026-10-01', end: '2026-10-15' });
  assert.deepEqual(reportRange('monthly', '2026-10-15'), { start: '2026-09-01', end: '2026-09-30' });
});
