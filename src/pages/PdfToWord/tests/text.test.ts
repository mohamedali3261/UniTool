import test from 'node:test';
import assert from 'node:assert/strict';
import { groupItemsToLines, linesToParagraphs, isArabicText, countWords, buildPlainText, type RawItem } from '../utils/text';

const item = (str: string, x: number, y: number, width = str.length * 6, height = 12): RawItem => ({ str, x, y, width, height });

test('items on the same baseline become one line, separated by a space when there is a gap', () => {
  const lines = groupItemsToLines([
    item('Hello', 50, 700),
    item('world', 100, 700.3),
    item('Second', 50, 680),
  ]);
  assert.deepEqual(lines.map(l => l.text), ['Hello world', 'Second']);
});

test('touching fragments are glued without a space', () => {
  const lines = groupItemsToLines([item('Hel', 50, 700, 18), item('lo', 68, 700, 12)]);
  assert.deepEqual(lines.map(l => l.text), ['Hello']);
});

test('lines are returned top to bottom', () => {
  const lines = groupItemsToLines([item('bottom', 50, 100), item('top', 50, 500)]);
  assert.deepEqual(lines.map(l => l.text), ['top', 'bottom']);
});

test('a large vertical gap starts a new paragraph', () => {
  const lines = groupItemsToLines([
    item('A1', 50, 700), item('A2', 50, 686), item('A3', 50, 672),
    item('B1', 50, 630), item('B2', 50, 616),
  ]);
  const paragraphs = linesToParagraphs(lines);
  assert.equal(paragraphs.length, 2);
  assert.equal(paragraphs[0].text, 'A1 A2 A3');
  assert.equal(paragraphs[1].text, 'B1 B2');
  assert.equal(paragraphs[1].startsNewParagraph, true);
});

test('Arabic text is detected and flagged for right-to-left output', () => {
  assert.equal(isArabicText('مرحبا بكم في الأداة'), true);
  assert.equal(isArabicText('Hello world'), false);
  assert.equal(isArabicText('مرحبا hello'), true);
  const paragraphs = linesToParagraphs(groupItemsToLines([item('مرحبا بالعالم', 300, 700)]));
  assert.equal(paragraphs[0].rtl, true);
});

test('countWords ignores extra whitespace', () => {
  assert.equal(countWords('  one   two three '), 3);
  assert.equal(countWords('   '), 0);
});

test('plain text export has page markers and a UTF-8 BOM', () => {
  const out = buildPlainText(
    [{ pageNum: 1, paragraphs: [{ text: 'First', startsNewParagraph: true, rtl: false }] },
     { pageNum: 2, paragraphs: [] }],
    { pageHeadings: true, pageLabel: n => `Page ${n}` },
  );
  assert.equal(out.charCodeAt(0), 0xfeff);
  assert.ok(out.includes('--- Page 1 ---\n\nFirst'));
  assert.ok(out.includes('--- Page 2 ---'));
});
