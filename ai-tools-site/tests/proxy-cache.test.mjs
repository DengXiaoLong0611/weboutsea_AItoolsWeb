import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSupabaseAuthCookie, shouldBypassAuthProxy } from '../src/lib/supabase/proxy-policy.ts';

test('hasSupabaseAuthCookie detects standard and chunked Supabase auth cookies only', () => {
  assert.equal(hasSupabaseAuthCookie([]), false);
  assert.equal(hasSupabaseAuthCookie([{ name: 'site_locale' }, { name: 'pet_portrait_guest' }]), false);
  assert.equal(hasSupabaseAuthCookie([{ name: 'sb-abcdef1234-auth-token' }]), true);
  assert.equal(hasSupabaseAuthCookie([{ name: 'sb-abcdef1234-auth-token.0' }]), true);
});

test('anonymous visitors on /en and /zh bypass auth round-trip and private no-store header', () => {
  assert.equal(shouldBypassAuthProxy('/en', []), true);
  assert.equal(shouldBypassAuthProxy('/zh', [{ name: 'site_locale' }]), true);
});

test('signed-in visitors on /en or /zh still refresh auth and stay private no-store', () => {
  assert.equal(shouldBypassAuthProxy('/en', [{ name: 'sb-projref-auth-token' }]), false);
  assert.equal(shouldBypassAuthProxy('/zh', [{ name: 'sb-projref-auth-token.1' }]), false);
});

test('protected routes never bypass auth proxy even without cookies', () => {
  assert.equal(shouldBypassAuthProxy('/account', []), false);
  assert.equal(shouldBypassAuthProxy('/auth/login', []), false);
  assert.equal(shouldBypassAuthProxy('/notes', []), false);
  assert.equal(shouldBypassAuthProxy('/', []), false);
});
