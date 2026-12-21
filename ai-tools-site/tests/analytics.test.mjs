import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractUtmParams,
  sanitizeAnalyticsParams,
  sanitizePagePath,
  validGaMeasurementId,
} from '../src/lib/analytics/events.ts';

test('validGaMeasurementId accepts valid GA4 IDs and rejects empty or malformed values', () => {
  assert.equal(validGaMeasurementId('G-ABC1234567'), 'G-ABC1234567');
  assert.equal(validGaMeasurementId('  G-9XYZ1234  '), 'G-9XYZ1234');
  assert.equal(validGaMeasurementId(''), null);
  assert.equal(validGaMeasurementId(undefined), null);
  assert.equal(validGaMeasurementId('UA-12345-1'), null);
  assert.equal(validGaMeasurementId('G-123<script>'), null);
});

test('sanitizeAnalyticsParams drops disallowed keys and sensitive PII values', () => {
  const clean = sanitizeAnalyticsParams({
    locale: 'en',
    scene: 'studio',
    plan: 'favorite',
    value: 19.99,
    currency: 'USD',
    email: 'owner@example.com',
    filename: 'my-dog.jpg',
    token: 'secret-recovery-token',
    reason: 'user@example.com failed',
    from: 'https://pet-with-me.com/en#restore=abc',
    surface: 'photo.heic',
    count: 3,
  });
  assert.deepEqual(clean, {
    locale: 'en',
    scene: 'studio',
    plan: 'favorite',
    value: 19.99,
    currency: 'USD',
    count: 3,
  });
});

test('sanitizePagePath strips query strings and hash fragments to avoid leaking tokens', () => {
  assert.equal(sanitizePagePath('/en/tools/pet-portrait?checkout_id=ch_123#restore=secret'), '/en/tools/pet-portrait');
  assert.equal(sanitizePagePath('en/gift?utm_source=pinterest'), '/en/gift');
});

test('extractUtmParams keeps clean UTM tags and filters sensitive payloads', () => {
  const utm = extractUtmParams('?utm_source=pinterest&utm_medium=social&utm_campaign=parent_gift&utm_content=before_after_01&checkout_id=ch_999&utm_term=user@mail.com');
  assert.deepEqual(utm, {
    utm_source: 'pinterest',
    utm_medium: 'social',
    utm_campaign: 'parent_gift',
    utm_content: 'before_after_01',
  });
});
