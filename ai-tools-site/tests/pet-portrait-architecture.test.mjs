import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { priceInCents } from '../src/lib/pet-portrait/catalog.ts';

test('pet-portrait.tsx is a Server Component shell without use client directive', () => {
  const source = readFileSync(new URL('../src/components/pet-portrait.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /^\s*['"]use client['"]/);
  assert.match(source, /<PetPortraitStudio/);
  assert.match(source, /className="portrait-faq"/);
  assert.match(source, /className="portrait-how"/);
});

test('interactive studio removes legacy per-image checkout branches and old prices', () => {
  const studio = readFileSync(new URL('../src/components/pet-portrait-studio.tsx', import.meta.url), 'utf8');
  assert.match(studio, /^\s*['"]use client['"]/);
  assert.doesNotMatch(studio, /priceInCents/);
  assert.doesNotMatch(studio, /action=checkout/);
  assert.doesNotMatch(studio, /portrait-order(?!-buttons)/);
});

test('portrait-rounds removes legacy US$5 batch checkout UI', () => {
  const rounds = readFileSync(new URL('../src/components/portrait-rounds.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(rounds, /US\$5/);
  assert.doesNotMatch(rounds, /action:\s*'checkout'/);
});

test('catalog retains priceInCents export for historical server order verification', () => {
  assert.equal(priceInCents(1), 1300);
  assert.equal(priceInCents(3), 2300);
});
