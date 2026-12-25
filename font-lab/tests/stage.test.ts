import assert from 'node:assert/strict';
import test from 'node:test';
import { viewMapper, zoomAround } from '../canvas/useStageView';
import { glyphPreviewFrame } from '../core/geometry';
import { glyphPngDataUrl } from '../core/exporter';
import type { GlyphContour } from '../core/fontEngine';

const point = (x: number, y: number) => ({ x, y, onCurve: true, contour: 0, index: 0, contourIndex: 0 });

test('the stage centres the selected glyph bounds without changing font coordinates', () => {
  const mapper = viewMapper({
    width: 800,
    height: 600,
    zoom: 1,
    pan: { x: 0, y: 0 },
    upm: 1000,
    padding: 46,
    focus: { x1: 100, y1: 200, x2: 300, y2: 400 },
  });
  const center = mapper.toScreen(200, 300);
  assert.ok(Math.abs(center.x - 400) < 0.001);
  assert.ok(Math.abs(center.y - 300) < 0.001);
  const roundTrip = mapper.toFont(center.x, center.y);
  assert.ok(Math.abs(roundTrip.x - 200) < 0.001);
  assert.ok(Math.abs(roundTrip.y - 300) < 0.001);
});

test('zoom around the pointer preserves the focused font coordinate', () => {
  const viewport = {
    width: 800,
    height: 600,
    zoom: 1,
    pan: { x: 0, y: 0 },
    upm: 1000,
    padding: 46,
    focus: { x1: 100, y1: 200, x2: 300, y2: 400 },
  };
  const pointer = { x: 170, y: 130 };
  const fontPoint = viewMapper(viewport).toFont(pointer.x, pointer.y);
  const result = zoomAround(viewport, 1.5, pointer);
  const screen = viewMapper({ ...viewport, zoom: result.zoom, pan: result.pan }).toScreen(fontPoint.x, fontPoint.y);
  assert.ok(Math.abs(screen.x - pointer.x) < 0.001);
  assert.ok(Math.abs(screen.y - pointer.y) < 0.001);
});

test('the stage keeps the em centre when a glyph has no visible bounds', () => {
  const mapper = viewMapper({ width: 800, height: 600, zoom: 1, pan: { x: 0, y: 0 }, upm: 1000, padding: 46 });
  const center = mapper.toScreen(500, 500);
  assert.ok(Math.abs(center.x - 400) < 0.001);
  assert.ok(Math.abs(center.y - 300) < 0.001);
});

test('the shared preview frame centres the y-flipped glyph in thumbnails and PNGs', () => {
  const contours: GlyphContour[] = [{ closed: true, points: [point(100, 200), point(300, 400)] }];
  const frame = glyphPreviewFrame(contours, 1000);
  assert.equal(frame.x + frame.size / 2, 200);
  assert.equal(frame.y + frame.size / 2, 700);
  assert.ok(frame.size > 200);
  assert.deepEqual(glyphPreviewFrame([], 1000), { x: 0, y: 0, size: 1000 });
});

test('glyph PNG rendering uses the same centred frame and requested output size', () => {
  const contours: GlyphContour[] = [{
    closed: true,
    points: [point(100, 200), point(300, 200), point(300, 400), point(100, 400)],
  }];
  const operations: Array<{ x: number; y: number }> = [];
  class Path2DMock {
    moveTo(x: number, y: number) { operations.push({ x, y }); }
    lineTo(x: number, y: number) { operations.push({ x, y }); }
    quadraticCurveTo(_x1: number, _y1: number, x: number, y: number) { operations.push({ x, y }); }
    bezierCurveTo(_x1: number, _y1: number, _x2: number, _y2: number, x: number, y: number) { operations.push({ x, y }); }
    closePath() { /* no coordinates to record */ }
  }
  const context = { clearRect() {}, fill() {}, fillStyle: '' };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toDataURL: () => 'data:image/png;base64,AA==',
  };
  const globals = globalThis as any;
  const previousDocument = globals.document;
  const previousPath2D = globals.Path2D;
  globals.document = { createElement: (tag: string) => tag === 'canvas' ? canvas : {} };
  globals.Path2D = Path2DMock;
  try {
    assert.equal(glyphPngDataUrl(contours, 1000, 512), 'data:image/png;base64,AA==');
    assert.equal(canvas.width, 512);
    assert.equal(canvas.height, 512);
    const xs = operations.map((operation) => operation.x);
    const ys = operations.map((operation) => operation.y);
    const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
    assert.ok(Math.abs(centerX - 256) < 0.001, `PNG x centre was ${centerX}`);
    assert.ok(Math.abs(centerY - 256) < 0.001, `PNG y centre was ${centerY}`);
  } finally {
    if (previousDocument === undefined) delete globals.document;
    else globals.document = previousDocument;
    if (previousPath2D === undefined) delete globals.Path2D;
    else globals.Path2D = previousPath2D;
  }
});
