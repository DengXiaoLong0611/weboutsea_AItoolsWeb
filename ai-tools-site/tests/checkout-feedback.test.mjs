import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutFailure } from '../src/lib/creem/checkout-feedback.ts';

test('checkout failures distinguish login, security and service errors without inventing a card decline', () => {
  assert.equal(checkoutFailure(401, 'creditsLogin'), 'login');
  assert.equal(checkoutFailure(403, 'invalidOrigin'), 'security');
  assert.equal(checkoutFailure(503, 'creditsUnavailable'), 'unavailable');
  assert.equal(checkoutFailure(502, 'card_declined'), 'unavailable');
  assert.equal(checkoutFailure(400, '<private provider payload>'), 'unavailable');
  assert.equal(checkoutFailure(undefined), 'connection');
});
