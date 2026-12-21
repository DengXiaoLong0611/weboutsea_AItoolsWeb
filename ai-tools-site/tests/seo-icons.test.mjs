import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function readPngDimensions(relativePath) {
  const buf = readFileSync(new URL(relativePath, import.meta.url));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${relativePath} must be a valid PNG`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('stable PNG brand icons exist in public/ with Google and Apple standard dimensions', () => {
  assert.deepEqual(readPngDimensions('../public/icon-96.png'), { width: 96, height: 96 });
  assert.deepEqual(readPngDimensions('../public/icon-192.png'), { width: 192, height: 192 });
  assert.deepEqual(readPngDimensions('../public/apple-touch-icon.png'), { width: 180, height: 180 });
});

test('localized and legacy layouts declare stable non-hashed icon URLs', () => {
  for (const layoutPath of ['../src/app/(localized)/[locale]/layout.tsx', '../src/app/(legacy)/layout.tsx']) {
    const source = readFileSync(new URL(layoutPath, import.meta.url), 'utf8');
    assert.match(source, /url:\s*"\/icon-96\.png"/);
    assert.match(source, /url:\s*"\/icon-192\.png"/);
    assert.match(source, /url:\s*"\/apple-touch-icon\.png"/);
  }
});
