import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePageRange, uniqueName } from '../../../utils/pageRange';

test('parsePageRange accepts ranges, single pages and mixed separators', () => {
  assert.deepEqual(parsePageRange('1-3, 5', 10), { pages: [1, 2, 3, 5] });
  assert.deepEqual(parsePageRange('5 2 2-3', 10), { pages: [2, 3, 5] });
  assert.deepEqual(parsePageRange('1–2 ، 4', 5), { pages: [1, 2, 4] });
});

test('parsePageRange rejects empty, out-of-range and reversed input', () => {
  assert.deepEqual(parsePageRange('   ', 5), { error: 'empty' });
  assert.deepEqual(parsePageRange('0', 5), { error: 'invalid' });
  assert.deepEqual(parsePageRange('6', 5), { error: 'invalid' });
  assert.deepEqual(parsePageRange('4-2', 5), { error: 'invalid' });
  assert.deepEqual(parsePageRange('abc', 5), { error: 'invalid' });
});

test('uniqueName suffixes duplicates before the extension', () => {
  const used = new Set<string>();
  assert.equal(uniqueName('page.png', used), 'page.png');
  assert.equal(uniqueName('page.png', used), 'page-2.png');
  assert.equal(uniqueName('page.png', used), 'page-3.png');
  assert.equal(uniqueName('noext', used), 'noext');
  assert.equal(uniqueName('noext', used), 'noext-2');
});
