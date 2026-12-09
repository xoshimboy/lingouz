import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatUzPhoneDisplay,
  getTopicsForCourses,
  isValidUzPhone,
  normalizeUzPhone,
  validateLeadPayload,
} from './onboarding';

test('formatUzPhoneDisplay masks progressive Uzbek phone input cleanly', () => {
  assert.equal(formatUzPhoneDisplay(''), '+998 ');
  assert.equal(formatUzPhoneDisplay('+998 90'), '+998 90');
  assert.equal(formatUzPhoneDisplay('+998901234567'), '+998 90 123 45 67');
  assert.equal(formatUzPhoneDisplay('998991112233999'), '+998 99 111 22 33');
});

test('normalizeUzPhone and isValidUzPhone accept valid UZ numbers and reject invalid ones', () => {
  assert.equal(normalizeUzPhone('+998 90 123 45 67'), '+998901234567');
  assert.equal(normalizeUzPhone('998712345678'), '+998712345678');
  assert.equal(isValidUzPhone('+998 33 555 44 33'), true);

  // Too short or foreign or invalid prefix
  assert.equal(isValidUzPhone('+998 90 123 45'), false);
  assert.equal(isValidUzPhone('+7 999 123 45 67'), false);
  assert.equal(isValidUzPhone('+998 11 123 45 67'), false);
});

test('getTopicsForCourses returns merged deduplicated topics for selected courses', () => {
  const topics = getTopicsForCourses(['Ingliz tili', 'Mobilografiya']);
  assert.ok(topics.includes('Noldan boshlayman'));
  assert.ok(topics.includes('Grammatika'));
  assert.ok(topics.includes('Kamera sozlamalari'));
  assert.equal(topics.includes('Excel jadvallar'), false);
});

test('validateLeadPayload enforces consent, valid UZ phone, max name length, and array bounds', () => {
  const noConsent = validateLeadPayload({
    name: 'Aziz',
    phone: '+998 90 123 45 67',
    consent: false,
  });
  assert.equal(noConsent.ok, false);

  const badPhone = validateLeadPayload({
    name: 'Aziz',
    phone: '+998 90 12',
    consent: true,
  });
  assert.equal(badPhone.ok, false);

  const longName = 'A'.repeat(90);
  const valid = validateLeadPayload({
    name: longName,
    phone: '+998 90 123 45 67',
    interested_courses: ['Ingliz tili', 'Ingliz tili'],
    interested_topics: Array.from({ length: 40 }, (_, i) => `Mavzu ${i}`),
    consent: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.phone, '+998901234567');
    assert.equal(valid.data.name.length, 60);
    assert.deepEqual(valid.data.interested_courses, ['Ingliz tili']);
    assert.equal(valid.data.interested_topics.length, 30);
  }
});
