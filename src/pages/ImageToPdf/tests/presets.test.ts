import test from 'node:test';
import assert from 'node:assert/strict';
import { PDF_PRESETS } from '../utils/presets';
import { getPageSize, PAGE_SIZES } from '../utils/pdf';

test('every Images → PDF preset has unique ids and labels', () => {
  const ids = PDF_PRESETS.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of PDF_PRESETS) {
    assert.ok(p.labelAr && p.labelEn && p.descAr && p.descEn, `preset ${p.id} needs labels`);
    assert.ok(Object.keys(p.patch).length > 0);
  }
});

test('contact sheet preset fills 4 images per page', () => {
  const contact = PDF_PRESETS.find(p => p.id === 'contact');
  assert.equal(contact?.patch.imagesPerPage, 4);
});

test('getPageSize: fit mode uses image size plus margins', () => {
  assert.deepEqual(getPageSize('fit', 'auto', 400, 300, 10), { width: 420, height: 320 });
});

test('getPageSize: auto orientation follows image aspect ratio', () => {
  const landscape = getPageSize('a4', 'auto', 800, 400, 0);
  const portrait = getPageSize('a4', 'auto', 400, 800, 0);
  assert.equal(landscape.width, PAGE_SIZES.a4.h);
  assert.equal(portrait.width, PAGE_SIZES.a4.w);
});
