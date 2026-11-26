import test from 'node:test';
import assert from 'node:assert/strict';
import { getAgeFromDateOfBirth, isAdultDateOfBirth, latestEligibleDateOfBirth } from './ageEligibility.js';

const today = new Date(2026, 10, 26);

test('requires exactly 18 or older', () => {
  assert.equal(isAdultDateOfBirth('2008-11-26', today), true);
  assert.equal(isAdultDateOfBirth('2008-11-27', today), false);
  assert.equal(isAdultDateOfBirth('2009-01-01', today), false);
  assert.equal(getAgeFromDateOfBirth('2000-01-01', today), 26);
});

test('rejects malformed, impossible and future dates', () => {
  assert.equal(isAdultDateOfBirth('2008-02-30', today), false);
  assert.equal(isAdultDateOfBirth('not-a-date', today), false);
  assert.equal(isAdultDateOfBirth('2027-01-01', today), false);
});

test('computes latest eligible date and clamps leap-day years', () => {
  assert.equal(latestEligibleDateOfBirth(today), '2008-11-26');
  assert.equal(latestEligibleDateOfBirth(new Date(2024, 1, 29)), '2006-02-28');
});
