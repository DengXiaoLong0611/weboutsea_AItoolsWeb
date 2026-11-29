import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseLocale } from '../src/lib/i18n.ts';

test('saved supported preference overrides the English default', () => {
  assert.equal(chooseLocale('en'), 'en');
  assert.equal(chooseLocale('zh'), 'zh');
});

test('English is the default when no supported preference is saved', () => {
  assert.equal(chooseLocale(), 'en');
  assert.equal(chooseLocale(undefined), 'en');
  assert.equal(chooseLocale('invalid'), 'en');
});
