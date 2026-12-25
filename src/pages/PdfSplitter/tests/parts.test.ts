import test from 'node:test';
import assert from 'node:assert/strict';
import { buildParts } from '../utils';
import type { SplitFile } from '../types';

const file: SplitFile = { name: 'doc', data: new Uint8Array(), pageCount: 7 };

test('extract keeps only the selected pages, sorted', () => {
  const r = buildParts(file, 'extract', new Set([5, 2]), 1, '');
  assert.deepEqual(r, { parts: [{ name: 'doc_extract.pdf', pages: [2, 5] }] });
});

test('extract with nothing selected is an error', () => {
  assert.deepEqual(buildParts(file, 'extract', new Set(), 1, ''), { error: 'none' });
});

test('remove keeps every page that is not selected', () => {
  const r = buildParts(file, 'remove', new Set([1, 7]), 1, '');
  assert.deepEqual(r, { parts: [{ name: 'doc_remove.pdf', pages: [2, 3, 4, 5, 6] }] });
});

test('removing every page leaves nothing to output', () => {
  assert.deepEqual(buildParts(file, 'remove', new Set([1, 2, 3, 4, 5, 6, 7]), 1, ''), { error: 'none' });
});

test('every N splits into chunks with a short last part', () => {
  const r = buildParts(file, 'every', new Set(), 3, '');
  assert.ok('parts' in r);
  assert.deepEqual(r.parts.map(p => p.pages), [[1, 2, 3], [4, 5, 6], [7]]);
  assert.deepEqual(r.parts.map(p => p.name), ['doc_part-1.pdf', 'doc_part-2.pdf', 'doc_part-3.pdf']);
});

test('every with an invalid N is an error', () => {
  assert.deepEqual(buildParts(file, 'every', new Set(), 0, ''), { error: 'every' });
  assert.deepEqual(buildParts(file, 'every', new Set(), NaN, ''), { error: 'every' });
});

test('ranges: each comma group becomes its own file', () => {
  const r = buildParts(file, 'ranges', new Set(), 1, '1-3, 6');
  assert.ok('parts' in r);
  assert.deepEqual(r.parts.map(p => p.pages), [[1, 2, 3], [6]]);
});

test('ranges: an out-of-bounds or empty input is an error', () => {
  assert.deepEqual(buildParts(file, 'ranges', new Set(), 1, '1-9'), { error: 'range' });
  assert.deepEqual(buildParts(file, 'ranges', new Set(), 1, '   '), { error: 'range' });
});
