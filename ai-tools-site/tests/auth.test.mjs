import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmationDestination, validSiteUrl } from '../src/lib/supabase/policy.ts';
test('confirmation only accepts signup and recovery purposes', () => {
  assert.equal(confirmationDestination('signup'), '/');
  assert.equal(confirmationDestination('recovery'), '/auth/update-password');
  for (const value of ['invite', 'email_change', '//evil.com', null, '']) assert.equal(confirmationDestination(value), null);
});
test('site origin rejects paths, insecure public hosts and embedded credentials', () => {
  assert.equal(validSiteUrl('https://example.com'), 'https://example.com');
  assert.equal(validSiteUrl('http://localhost:3000'), 'http://localhost:3000');
  for (const value of [undefined, 'http://example.com', 'https://a:b@example.com', 'https://example.com/path', 'https://example.com?x=y']) assert.equal(validSiteUrl(value), null);
});

import { authDestination } from '../src/lib/supabase/policy.ts';
test('login only keeps explicit gallery and portrait plan anchors', () => {
  for (const path of ['/en/tools/pet-portrait#package-single','/zh/tools/pet-portrait#package-favorite','/en/tools/pet-portrait?lang=fr#package-keepsake','/en/tools/pet-portrait#portrait-results'])
    assert.equal(authDestination(path), path);
  for (const path of ['//other.example/#package-single','/en/tools/pet-portrait#package-fake','/en/tools/pet-portrait?redirect=x#package-single'])
    assert.equal(authDestination(path), '/');
});
