import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOOGLE_PLAY_ASSET_GROUPS,
  googlePlayAssetTypeFromTemplateCategory,
  inferGooglePlayAssetType,
  inspectGooglePlayAssets,
  layoutGooglePlayAssetBoard,
  matchesGooglePlayAspectRatio,
} from '../src/utils/googlePlayAssets';
import { TEMPLATE_CATALOG } from '../src/data/templates';
import type { GooglePlayAssetFrame } from '../src/utils/googlePlayAssets';
import { parseProjectFile } from '../src/utils/projectFile';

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
  asset('phone-portrait', 'phone-screenshot', 1080, 1920),
  asset('phone-landscape', 'phone-screenshot', 1920, 1080),
  asset('foldable-square', 'foldable-screenshot', 1200, 1200),
  asset('foldable-open-landscape', 'foldable-screenshot', 1280, 960),
  asset('foldable-outer-portrait', 'foldable-screenshot', 1200, 1920),
];

test('current and legacy Google Play template categories map to the four asset groups', () => {
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-icon'), 'app-icon');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-feature'), 'feature-graphic');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-phone'), 'phone-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-foldable'), 'foldable-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-tablet7'), 'foldable-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('gp-tablet10'), 'foldable-screenshot');
  assert.equal(googlePlayAssetTypeFromTemplateCategory('social'), undefined);
});

test('one complete editable board validates the icon, feature graphic, phone and required foldable ratios', () => {
  const inspection = inspectGooglePlayAssets(completeSet);
  assert.equal(inspection.ready, true);
  assert.deepEqual(inspection.issues, []);
  assert.deepEqual(inspection.groups.map(({ type }) => type), [
    'app-icon', 'feature-graphic', 'phone-screenshot', 'foldable-screenshot',
  ]);
  assert.deepEqual(
    inspection.groups.map(({ validFrameCount }) => validFrameCount),
    [1, 1, 2, 3],
  );
  assert.deepEqual(
    inspection.groups.find((group) => group.type === 'foldable-screenshot')?.exportFrames.map(({ id }) => id),
    ['foldable-square', 'foldable-open-landscape', 'foldable-outer-portrait'],
  );
});

test('phone and foldable groups enforce minimum counts and all three required foldable ratios', () => {
  const missingPhoneAndFoldable = completeSet.filter((frame) =>
    !['phone-landscape', 'foldable-open-landscape', 'foldable-outer-portrait'].includes(frame.id),
  );
  const inspection = inspectGooglePlayAssets(missingPhoneAndFoldable);
  assert.equal(inspection.ready, false);
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'missing'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'foldable-screenshot' && issue.code === 'missing'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'foldable-screenshot' && issue.code === 'missing-required-ratio' && issue.aspectRatio === '4:3'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'foldable-screenshot' && issue.code === 'missing-required-ratio' && issue.aspectRatio === '10:16'));
});

test('screenshot dimensions, accepted ratios, and maximum counts follow the Play requirements', () => {
  const invalid: GooglePlayAssetFrame[] = [
    asset('bad-icon', 'app-icon', 500, 512),
    asset('bad-feature', 'feature-graphic', 1024, 512),
    asset('small-phone', 'phone-screenshot', 319, 568),
    asset('large-phone', 'phone-screenshot', 3841, 2160),
    asset('bad-ratio-phone', 'phone-screenshot', 1080, 1350),
    ...Array.from({ length: 9 }, (_, index) => asset(`extra-phone-${index}`, 'phone-screenshot', 1080, 1920)),
    asset('small-foldable', 'foldable-screenshot', 900, 900),
    asset('bad-ratio-foldable', 'foldable-screenshot', 1100, 1000),
  ];
  const inspection = inspectGooglePlayAssets(invalid);
  assert.equal(inspection.ready, false);
  assert.ok(inspection.issues.some((issue) => issue.type === 'app-icon' && issue.code === 'dimensions'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'feature-graphic' && issue.code === 'dimensions'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'min-dimension'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'max-dimension'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'aspect-ratio'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'phone-screenshot' && issue.code === 'too-many'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'foldable-screenshot' && issue.code === 'min-dimension'));
  assert.ok(inspection.issues.some((issue) => issue.type === 'foldable-screenshot' && issue.code === 'aspect-ratio'));
});

test('the unified board keeps all four asset groups together in neighboring columns', () => {
  const board = layoutGooglePlayAssetBoard(completeSet);
  const boundsFor = (type: GooglePlayAssetFrame['googlePlayAssetType']) => {
    const members = board.filter((frame) => frame.googlePlayAssetType === type);
    return {
      minX: Math.min(...members.map((frame) => frame.x)),
      maxX: Math.max(...members.map((frame) => frame.x + frame.width)),
      ys: members.map((frame) => frame.y),
    };
  };
  const icon = boundsFor('app-icon');
  const feature = boundsFor('feature-graphic');
  const phone = boundsFor('phone-screenshot');
  const foldable = boundsFor('foldable-screenshot');
  assert.ok(icon.maxX < feature.minX);
  assert.ok(feature.maxX < phone.minX);
  assert.ok(phone.maxX < foldable.minX);
  assert.deepEqual(phone.ys, [0, 2060]);
  assert.deepEqual(foldable.ys, [0, 1340, 2440]);
});

test('all explicitly accepted foldable ratios are recognized without rounding', () => {
  const sizes = [
    ['1:1', 1200, 1200],
    ['4:3', 1280, 960],
    ['3:4', 960, 1280],
    ['16:10', 1600, 1000],
    ['10:16', 1200, 1920],
    ['16:9', 1920, 1080],
    ['9:16', 1080, 1920],
  ] as const;
  for (const [ratio, width, height] of sizes) {
    assert.equal(matchesGooglePlayAspectRatio({ width, height }, ratio), true, ratio);
  }
  assert.equal(matchesGooglePlayAspectRatio({ width: 1081, height: 1920 }, '9:16'), false);
});

test('legacy tablet metadata and titles are treated as foldable screenshots', () => {
  assert.equal(inferGooglePlayAssetType(asset('old-tab7', 'tablet-7-screenshot', 1080, 1920)), 'foldable-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-tab10', 'tablet-10-screenshot', 1080, 1920)), 'foldable-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('legacy-tablet-title', undefined, 1080, 1920, '10-inch Tablet — Chat')), 'foldable-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('legacy-fold-title', undefined, 1200, 1200, 'Foldable — Unfolded 1:1')), 'foldable-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-phone', undefined, 1080, 1920, 'Phone Shot — Wallet')), 'phone-screenshot');
  assert.equal(inferGooglePlayAssetType(asset('old-icon', undefined, 512, 512, 'App Icon')), 'app-icon');
  assert.equal(inferGooglePlayAssetType(asset('other', undefined, 1080, 1080, 'Square social post')), undefined);
});

test('the template catalog has one starter for each required Play size rather than variant galleries', () => {
  const playTemplates = TEMPLATE_CATALOG.filter((template) => template.cat.startsWith('gp-'));
  assert.equal(playTemplates.length, 7);
  assert.equal(playTemplates.filter((template) => template.cat === 'gp-icon').length, 1);
  assert.equal(playTemplates.filter((template) => template.cat === 'gp-feature').length, 1);
  const phone = playTemplates.filter((template) => template.cat === 'gp-phone');
  assert.equal(phone.length, 2);
  assert.deepEqual(phone.map(({ baseW, baseH }) => [baseW, baseH]), [[1080, 1920], [1920, 1080]]);
  const foldable = playTemplates.filter((template) => template.cat === 'gp-foldable');
  assert.equal(foldable.length, 3);
  assert.deepEqual(foldable.map(({ baseW, baseH }) => [baseW, baseH]), [[1200, 1200], [1280, 960], [1200, 1920]]);
  assert.ok(playTemplates.every((template) => template.exactSize));
});

test('file import accepts the new foldable screenshot metadata and keeps legacy values loadable', () => {
  const baseProject = {
    title: 'Play assets',
    width: 512,
    height: 512,
    canvasData: { background: '#fff', objects: [] },
    pages: [
      { id: 'foldable', title: 'Foldable', width: 1200, height: 1200, x: 0, y: 0, canvasData: { objects: [] }, googlePlayAssetType: 'foldable-screenshot' },
      { id: 'legacy', title: 'Old tablet', width: 1080, height: 1920, x: 1300, y: 0, canvasData: { objects: [] }, googlePlayAssetType: 'tablet-7-screenshot' },
    ],
  };
  const project = parseProjectFile({ format: 'unitool-designcraft', version: 1, project: baseProject });
  assert.equal(project.pages?.[0].googlePlayAssetType, 'foldable-screenshot');
  assert.equal(project.pages?.[1].googlePlayAssetType, 'tablet-7-screenshot');
});

test('asset limits match the four Google Play groups and upload constraints', () => {
  assert.deepEqual(
    GOOGLE_PLAY_ASSET_GROUPS.map(({ type, minCount, maxCount, width, height, maxBytes, minDimension, maxDimension }) => ({
      type, minCount, maxCount, width, height, maxBytes, minDimension, maxDimension,
    })),
    [
      { type: 'app-icon', minCount: 1, maxCount: 1, width: 512, height: 512, maxBytes: 1_048_576, minDimension: undefined, maxDimension: undefined },
      { type: 'feature-graphic', minCount: 1, maxCount: 1, width: 1024, height: 500, maxBytes: 15_728_640, minDimension: undefined, maxDimension: undefined },
      { type: 'phone-screenshot', minCount: 2, maxCount: 8, width: undefined, height: undefined, maxBytes: 8_388_608, minDimension: 320, maxDimension: 3840 },
      { type: 'foldable-screenshot', minCount: 3, maxCount: 8, width: undefined, height: undefined, maxBytes: 8_388_608, minDimension: 960, maxDimension: 3840 },
    ],
  );
  assert.deepEqual(GOOGLE_PLAY_ASSET_GROUPS[2].aspectRatios, ['9:16', '16:9']);
  assert.deepEqual(GOOGLE_PLAY_ASSET_GROUPS[3].requiredAspectRatios, ['1:1', '4:3', '10:16']);
  assert.deepEqual(GOOGLE_PLAY_ASSET_GROUPS[3].aspectRatios, ['4:3', '3:4', '16:10', '10:16', '1:1', '16:9', '9:16']);
});
