import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { generateDocxBlob } from '../utils/pdf';
import type { PdfPage } from '../types';

const pages: PdfPage[] = [
  { pageNum: 1, words: 2, chars: 11, rtl: false, paragraphs: [{ text: 'Hello world', startsNewParagraph: true, rtl: false }] },
  { pageNum: 2, words: 2, chars: 11, rtl: true, paragraphs: [{ text: 'مرحبا بالعالم', startsNewParagraph: true, rtl: true }] },
];
const opts = { direction: 'auto' as const, fontSize: 11 as const, pageHeadings: true, pageBreaks: true };

test('DOCX marks Arabic paragraphs as bidirectional and right-aligned', async () => {
  const blob = await generateDocxBlob(pages, opts, n => `Page ${n}`);
  const zip = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const xml = strFromU8(zip['word/document.xml']);
  assert.ok(xml.includes('مرحبا بالعالم'));
  assert.ok(xml.includes('<w:bidi/>'), 'expected bidi paragraph');
  assert.ok(xml.includes('<w:rtl/>'), 'expected rtl run');
  assert.ok(xml.includes('w:val="right"') || xml.includes('w:val="end"'));
  assert.ok(xml.includes('<w:br w:type="page"') || xml.includes('pageBreakBefore'), 'expected page break');
});
