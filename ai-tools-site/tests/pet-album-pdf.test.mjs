import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/tools/pet-photo/app.js', import.meta.url), 'utf8');
const functionSource = source.slice(source.indexOf('function canvasPdf('), source.indexOf('function currentPdfPage'));
const canvasPdf = vm.runInNewContext(functionSource + ';canvasPdf', { TextEncoder, Blob });

test('album PDF writes separate page sizes and byte-correct object offsets', async () => {
  const bytes = Buffer.from(await canvasPdf([
    { width: 1500, height: 2100, jpeg: Uint8Array.from([255, 216, 128, 255, 217]) },
    { width: 1200, height: 1800, jpeg: Uint8Array.from([255, 216, 255, 217]) },
  ]).arrayBuffer());
  const text = bytes.toString('latin1');
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/MediaBox \[0 0 360 504\]/);
  assert.match(text, /\/MediaBox \[0 0 288 432\]/);
  const xref = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(bytes.subarray(xref, xref + 4).toString(), 'xref');
  const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map(match => Number(match[1]));
  assert.equal(offsets.length, 8);
  offsets.forEach((offset, index) => assert.ok(bytes.subarray(offset, offset + 16).toString().startsWith(`${index + 1} 0 obj\n`)));
});
