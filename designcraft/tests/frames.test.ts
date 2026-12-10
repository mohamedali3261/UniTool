import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialFrames,
  suggestNextFramePosition,
  tidyFramesLayout,
  computeBoardBounds,
  snapFramePosition,
  findDropTargetFrame,
  buildTemplateCanvasData,
  syncFramesToProject,
  FRAME_DEFAULT_GAP,
  MAX_PROJECT_FRAMES,
} from '../src/utils/frames';
import { parseProjectFile } from '../src/utils/projectFile';
import { TEMPLATE_CATALOG } from '../src/data/templates';
import type { CanvasPage, ProjectItem } from '../src/types';

test('createInitialFrames builds single frame for legacy project and honors pages for multi-frame graphic project', () => {
  const legacy: ProjectItem = {
    id: 'p1',
    title: 'Legacy Poster',
    width: 1080,
    height: 1080,
    createdAt: 1,
    updatedAt: 1,
    canvasData: { background: '#ffffff', objects: [{ type: 'rect', left: 10, top: 10 }] },
  };
  const legacyFrames = createInitialFrames(legacy);
  assert.equal(legacyFrames.length, 1);
  assert.equal(legacyFrames[0].width, 1080);
  assert.equal(legacyFrames[0].x, 0);

  const multi: ProjectItem = {
    ...legacy,
    id: 'p2',
    pages: [
      { id: 'f1', title: 'Story', width: 1080, height: 1920, x: 0, y: 0, canvasData: { background: '#111111', objects: [] }, googlePlayAssetType: 'phone-screenshot' },
      { id: 'f2', title: 'Post', width: 1080, height: 1080, x: 1160, y: 0, canvasData: { background: '#222222', objects: [] } },
    ],
  };
  const multiFrames = createInitialFrames(multi);
  assert.equal(multiFrames.length, 2);
  assert.equal(multiFrames[1].title, 'Post');
  assert.equal(multiFrames[1].x, 1160);
  assert.equal(multiFrames[0].googlePlayAssetType, 'phone-screenshot');

  // Packaging projects stay single-sheet even if pages exists
  const carton: ProjectItem = {
    ...multi,
    packaging: { kind: 'tuck-box', size: { width: 80, height: 120, depth: 35 } } as any,
  };
  const cartonFrames = createInitialFrames(carton);
  assert.equal(cartonFrames.length, 1);
});

test('suggestNextFramePosition places new frames side by side without overlap and tidyFramesLayout resets clean grid', () => {
  const f1: CanvasPage = { id: 'f1', title: 'F1', width: 1080, height: 1080, x: 0, y: 0 };
  const p2 = suggestNextFramePosition([f1], 1080, 1080, 'f1');
  assert.equal(p2.x, 1080 + FRAME_DEFAULT_GAP);
  assert.equal(p2.y, 0);

  const messy: CanvasPage[] = [
    { id: 'a', title: 'A', width: 1000, height: 1000, x: 400, y: 300 },
    { id: 'b', title: 'B', width: 1000, height: 1000, x: 420, y: 310 },
  ];
  const clean = tidyFramesLayout(messy);
  assert.equal(clean[0].x, 0);
  assert.equal(clean[0].y, 0);
  assert.equal(clean[1].x, 1000 + FRAME_DEFAULT_GAP);
  assert.equal(clean[1].y, 0);
});

test('computeBoardBounds, snapFramePosition and findDropTargetFrame behave consistently', () => {
  const frames: CanvasPage[] = [
    { id: 'a', title: 'A', width: 800, height: 600, x: 0, y: 0 },
    { id: 'b', title: 'B', width: 800, height: 1000, x: 900, y: 100 },
  ];
  const bounds = computeBoardBounds(frames);
  assert.deepEqual(bounds, { minX: 0, minY: 0, maxX: 1700, maxY: 1100, width: 1700, height: 1100 });

  // Snap top edge near 0
  const snapped = snapFramePosition('b', 900, 6, 800, 1000, frames, 12);
  assert.equal(snapped.y, 0);
  assert.equal(snapped.guideY, 0);

  // Drop target detection ignores source frame and finds frame B
  assert.equal(findDropTargetFrame(frames, 'a', 100, 100), null);
  assert.equal(findDropTargetFrame(frames, 'a', 1100, 300)?.id, 'b');
});

test('buildTemplateCanvasData builds valid template artboard without replacing active frames', () => {
  const tpl = TEMPLATE_CATALOG[0];
  assert.ok(tpl);
  const built = buildTemplateCanvasData(tpl);
  assert.equal(built.width, tpl.baseW);
  assert.equal(built.height, tpl.baseH);
  assert.equal(built.canvasData.objects.length, tpl.objects.length);
});

test('syncFramesToProject keeps legacy single-frame clean and persists multi-frame pages', () => {
  const base: ProjectItem = {
    id: 'proj',
    title: 'My Design',
    width: 1080,
    height: 1080,
    createdAt: 1,
    updatedAt: 1,
    canvasData: { background: '#ffffff', objects: [] },
  };
  const single = createInitialFrames(base);
  const syncedSingle = syncFramesToProject(base, single, single[0].id);
  assert.equal(syncedSingle.pages, undefined);
  const taggedSingle = syncFramesToProject(
    base,
    [{ ...single[0], width: 1080, height: 1920, googlePlayAssetType: 'phone-screenshot' }],
    single[0].id,
  );
  assert.equal(taggedSingle.pages?.[0].googlePlayAssetType, 'phone-screenshot');

  const two: CanvasPage[] = [
    ...single,
    { id: 'frame-2', title: 'Frame 2', width: 1080, height: 1920, x: 1160, y: 0, canvasData: { background: '#000000', objects: [] } },
  ];
  const syncedTwo = syncFramesToProject(base, two, 'frame-2');
  assert.equal(syncedTwo.pages?.length, 2);
  assert.equal(syncedTwo.width, 1080);
  assert.equal(syncedTwo.height, 1920);
});

test('parseProjectFile validates multi-frame pages and rejects unsafe URLs or oversized frame lists', () => {
  const validJson = JSON.stringify({
    format: 'unitool-designcraft',
    version: 1,
    project: {
      title: 'Multi Frame Campaign',
      width: 1080,
      height: 1080,
      canvasData: { background: '#ffffff', objects: [] },
      pages: [
        { id: 'f1', title: 'Post', width: 1080, height: 1080, x: 0, y: 0, canvasData: { background: '#ffffff', objects: [] } },
        { id: 'f2', title: 'Story', width: 1080, height: 1920, x: 1160, y: 0, canvasData: { background: '#0f172a', objects: [{ type: 'rect', left: 20, top: 20, width: 100, height: 100 }] }, googlePlayAssetType: 'phone-screenshot' },
      ],
    },
  });
  const parsed = parseProjectFile(JSON.parse(validJson));
  assert.equal(parsed.pages?.length, 2);
  assert.equal(parsed.pages?.[1].width, 1080);
  assert.equal(parsed.pages?.[1].height, 1920);
  assert.equal(parsed.pages?.[1].googlePlayAssetType, 'phone-screenshot');

  const unsafePage = JSON.stringify({
    format: 'unitool-designcraft',
    version: 1,
    project: {
      title: 'Bad',
      width: 800,
      height: 800,
      canvasData: { background: '#ffffff', objects: [] },
      pages: [
        { id: 'f1', title: 'Clean', width: 800, height: 800, x: 0, y: 0, canvasData: { objects: [] } },
        { id: 'f2', title: 'Evil', width: 800, height: 800, x: 900, y: 0, canvasData: { objects: [{ type: 'image', src: 'https://evil.example/a.png' }] } },
      ],
    },
  });
  assert.throws(() => parseProjectFile(JSON.parse(unsafePage)), /RESOURCE/);

  const tooMany = Array.from({ length: MAX_PROJECT_FRAMES + 1 }, (_, i) => ({
    id: `f-${i}`,
    title: `Frame ${i}`,
    width: 400,
    height: 400,
    x: i * 450,
    y: 0,
    canvasData: { objects: [] },
  }));
  const tooManyJson = JSON.stringify({
    format: 'unitool-designcraft',
    version: 1,
    project: {
      title: 'Too Many',
      width: 400,
      height: 400,
      canvasData: { objects: [] },
      pages: tooMany,
    },
  });
  assert.throws(() => parseProjectFile(JSON.parse(tooManyJson)), /PROJECT/);
});
