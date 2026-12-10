import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_PLAY_ASSET_GROUPS,
  googlePlayAssetTypeFromTemplateCategory,
  inferGooglePlayAssetType,
  inspectGooglePlayAssets,
} from '../src/utils/googlePlayAssets';
import { TEMPLATE_CATALOG } from '../src/data/templates';
import type { GooglePlayAssetFrame } from '../src/utils/googlePlayAssets';

function asset(
  id: string,
  googlePlayAssetType: GooglePlayAssetFrame['googlePlayAssetType'],
  width: number,
  height: number,
  title = id,
): GooglePlayAssetFrame {
  return { id, title, width, height, googlePlayAssetType };
}

const completeSet: GooglePlayAssetFrame[] = [
  asset('icon', 'app-icon', 512, 512),
  asset('feature', 'feature-graphic', 1024, 500),
  asset('phone-1', 'phone-screenshot', 1080, 1920),
  asset('phone-2', 'phone-screenshot', 1920, 1080),
];

test('template categories map to the five Google Play asset types', () => {
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-icon'), 'app-icon');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-feature'), 'feature-graphic');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-phone'), 'phone-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-tablet7'), 'tablet-7-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-tablet10'), 'tablet-10-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('social'), undefined);
});

test('the bundle accepts exact icon and feature sizes and reuses valid phone shots for both tablet sets', () => {
  const inspection = inspectGooglePlayAssets(completeSet, true);
  assert.equal(inspection.ready, true);
  assert.deepEqual(inspection.issues, []);

  const tablet7 = inspection.groups.find((group) => group.type === 'tablet-7-screenshot')!;
  const tablet10 = inspection.groups.find((group) => group.type === 'tablet-10-screenshot')!;
  assert.equal(tablet7.exportFrames.length, 2);
  assert.equal(tablet7.reusedCount, 2);
  assert.equal(tablet10.exportFrames.length, 2);
  assert.equal(tablet10.reusedCount, 2);
});

test('tablet screenshots can be required as dedicated frames when phone reuse is disabled', () => {
  const inspection = inspectGooglePlayAssets(completeSet, false);
  assert.equal(inspection.ready, false);
  assert.ok(inspection.issues.some((issue) => issue.type === 'tablet-7-screenshot' && issue.code === 'missing'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'tablet-10-screenshot' && issue.code === 'missing'));
});

test('dedicated tablet frames replace phone reuse and remain in the correct device folders', () => {
  const frames = [
    ...completeSet,
    asset('tab7-1', 'tablet-7-screenshot', 1080, 1920),
    asset('tab7-2', 'tablet-7-screenshot', 1080, 1920),
    asset('tab10-1', 'tablet-10-screenshot', 1080, 1920),
    asset('tab10-2', 'tablet-10-screenshot', 1080, 1920),
  ];
  const inspection = inspectGooglePlayAssets(frames, true);
  assert.equal(inspection.ready, true);
  assert.equal(inspection.groups.find((group) => group.type === 'tablet-7-screenshot')?.reusedCount, 0);
  assert.equal(inspection.groups.find((group) => group.type === 'tablet-10-screenshot')?.reusedCount, 0);
});

test('pixel constraints reject wrong fixed sizes, non-Play screenshot ratios, undersized shots, and excess counts', () => {
  const invalid = [
    asset('bad-icon', 'app-icon', 500, 512),
    asset('bad-feature', 'feature-graphic', 1024, 512),
    asset('small-phone', 'phone-screenshot', 319, 568),
    asset('bad-ratio-phone', 'phone-screenshot', 1080, 1350),
    ...Array.from({ length: 9 }, (_, index) => asset(`extra-phone-${index}`, 'phone-screenshot', 1080, 1920)),
  ];
  const inspection = inspectGooglePlayAssets(invalid, false);
  assert.equal(inspection.ready, false);
  assert.ok(inspection.issues.some((issue) => issue.type === 'app-icon' && issue.code === 'dimensions'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'feature-graphic' && issue.code === 'dimensions'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'min-dimension'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'aspect-ratio'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'too-many'));
});

test('legacy template titles and exact dimensions are recognized when metadata is absent', () => {
  assert.equal(inferGooglePlayAssetType(asset('old-tab7', undefined, 1080, 1920, '7-inch Tablet — Dashboard')), 'tablet-7-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-tab10', undefined, 1080, 1920, '10" Tablet — Chat')), 'tablet-10-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-phone', undefined, 1080, 1920, 'Phone Shot — Wallet')), 'phone-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-icon', undefined, 512, 512, 'App Icon')), 'app-icon');
  assert.equal(inferGooglePlayAssetType(asset('other', undefined, 1080, 1080, 'Square social post')), undefined);
});

test('7-inch and 10-inch tablet templates export using an accepted 9:16 screenshot size', () => {
  const tabletTemplates = TEMPLATE_CATALOG.filter((template) => template.cat === 'gp-tablet7' || template.cat === 'gp-tablet10');
  assert.equal(tabletTemplates.length, 10);
  for (const template of tabletTemplates) {
    assert.equal(template.baseW, 1080);
    assert.equal(template.baseH, 1920);
    assert.equal(template.baseW * 16, template.baseH * 9);
  }
});

test('asset limits match the Play upload requirements in the request', () => {
  assert.deepEqual(
    GOOGLE_PLAY_ASSET_GROUPS.map(({ type, minCount, maxCount, width, height, maxBytes }) => ({
      type, minCount, maxCount, width, height, maxBytes,
    })),
    [
      { type: 'app-icon', minCount: 1, maxCount: 1, width: 512, height: 512, maxBytes: 1_048_576 },
      { type: 'feature-graphic', minCount: 1, maxCount: 1, width: 1024, height: 500, maxBytes: 15_728_640 },
      { type: 'phone-screenshot', minCount: 2, maxCount: 8, width: undefined, height: undefined, maxBytes: undefined },
      { type: 'tablet-7-screenshot', minCount: 2, maxCount: 8, width: undefined, height: undefined, maxBytes: undefined },
      { type: 'tablet-10-screenshot', minCount: 2, maxCount: 8, width: undefined, height: undefined, maxBytes: undefined },
    ],
  );
});
