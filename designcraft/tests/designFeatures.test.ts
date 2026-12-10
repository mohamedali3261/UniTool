import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fabric } from 'fabric';
import {
  autoLayoutSelection,
  applyResponsiveConstraints,
  clearResponsiveConstraints,
  setResponsiveConstraints,
} from '../src/advanced/core/layout';
import {
  createReusableComponent,
  loadComponentLibrary,
  persistComponentLibrary,
} from '../src/advanced/core/componentLibrary';
import { copyObjectStyle, pasteObjectStyle } from '../src/utils/objectStyleClipboard';
import { applyDesignPalette, replaceDesignColors } from '../src/utils/replaceDesignColors';

function fakeObject(type: string, values: Record<string, any> = {}) {
  const object: any = {
    type,
    left: 0,
    top: 0,
    width: 20,
    height: 20,
    scaleX: 1,
    scaleY: 1,
    ...values,
    set(patch: Record<string, any> | string, value?: any) {
      if (typeof patch === 'string') this[patch] = value;
      else Object.assign(this, patch);
      return this;
    },
    setCoords() { return this; },
    getBoundingRect() {
      return {
        left: this.left,
        top: this.top,
        width: this.width * this.scaleX,
        height: this.height * this.scaleY,
      };
    },
  };
  return object;
}

function fakeCanvas(objects: any[]) {
  return {
    getActiveObjects: () => objects,
    requestRenderAll() {},
  } as any;
}

test('appearance clipboard transfers text typography and effects without touching words or geometry', () => {
  const source = fakeObject('textbox', {
    text: 'Source words', left: 20, top: 30, width: 220, height: 50,
    fill: '#123456', stroke: '#111111', strokeWidth: 3,
    fontFamily: 'Cairo', fontSize: 42, fontWeight: 700, fontStyle: 'italic',
    underline: true, charSpacing: 5, lineHeight: 1.4, textAlign: 'right',
    styles: { 0: { 0: { fill: '#ff0000' } } }, initDimensions() {},
  });
  const target = fakeObject('textbox', {
    text: 'Keep this text', left: 310, top: 240, width: 180, height: 40,
    fill: '#000000', fontSize: 16, styles: { 0: { 0: { fill: '#00ff00' } } }, initDimensions() {},
  });
  const clipboard = copyObjectStyle(source);
  assert.equal(pasteObjectStyle(target, clipboard), true);
  assert.equal(target.text, 'Keep this text');
  assert.equal(target.left, 310);
  assert.equal(target.top, 240);
  assert.equal(target.width, 180);
  assert.equal(target.fill, '#123456');
  assert.equal(target.fontSize, 42);
  assert.equal(target.fontFamily, 'Cairo');
  assert.equal(target.underline, true);
  assert.deepEqual(target.styles, {});
});

test('appearance clipboard supports groups and broadcasts a copied shape style to every selected object', () => {
  const sourceGroup = fakeObject('group', { opacity: 0.6, shadow: { color: '#111111', blur: 4 } });
  const sourceA = fakeObject('rect', { fill: '#ef4444', stroke: '#222222', strokeWidth: 2 });
  const sourceB = fakeObject('circle', { fill: '#3b82f6', stroke: '#ffffff', strokeWidth: 1 });
  sourceGroup.getObjects = () => [sourceA, sourceB];
  sourceGroup._objects = [sourceA, sourceB];
  const targetGroup = fakeObject('group', { opacity: 1, shadow: null });
  const targetA = fakeObject('rect', { fill: '#000000' });
  const targetB = fakeObject('circle', { fill: '#000000' });
  targetGroup.getObjects = () => [targetA, targetB];
  targetGroup._objects = [targetA, targetB];
  targetGroup.addWithUpdate = () => {};

  assert.equal(pasteObjectStyle(targetGroup, copyObjectStyle(sourceGroup)), true);
  assert.equal(targetA.fill, '#ef4444');
  assert.equal(targetB.fill, '#3b82f6');
  assert.equal(targetGroup.opacity, 0.6);
  assert.equal(targetGroup.shadow.color, '#111111');
  assert.equal(targetGroup.shadow.blur, 4);

  const style = copyObjectStyle(fakeObject('rect', { fill: '#a855f7', stroke: '#ffffff', strokeWidth: 4 }));
  const selectedA = fakeObject('rect', { fill: '#000000' });
  const selectedB = fakeObject('image', { fill: '#000000', applyFilters() {} });
  assert.equal(pasteObjectStyle({ type: 'activeSelection', getObjects: () => [selectedA, selectedB], setCoords() {} }, style), true);
  assert.equal(selectedA.fill, '#a855f7');
  assert.equal(selectedB.fill, '#a855f7');
});

test('design-wide color replacement updates fills, nested group members, text runs, shadows, and the canvas background', () => {
  const nested = fakeObject('textbox', {
    fill: '#abc',
    styles: { 0: { 0: { fill: '#abc', stroke: '#abc' } } },
    shadow: { color: '#abc', blur: 4 },
  });
  const group = fakeObject('group');
  group.getObjects = () => [nested];
  group._objects = [nested];
  const root = fakeObject('rect', { fill: '#aabbcc', stroke: '#ABC', backgroundColor: '#abc' });
  const result = replaceDesignColors([group, root], { source: '#abc', target: '#123456' }, '#AABBCC');
  assert.equal(result.invalid, false);
  assert.equal(nested.fill, '#123456');
  assert.equal(nested.styles[0][0].stroke, '#123456');
  assert.equal(nested.shadow.color, '#123456');
  assert.equal(root.fill, '#123456');
  assert.equal(root.stroke, '#123456');
  assert.equal(result.background, '#123456');
  assert.ok(result.changed >= 7);
});

test('gradient stops can be replaced and recolored without flattening the fill', () => {
  const gradient = new fabric.Gradient({
    type: 'linear',
    coords: { x1: 0, y1: 0, x2: 200, y2: 0 },
    colorStops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
  });
  const object = fakeObject('rect', { fill: gradient });
  const result = replaceDesignColors([object], { source: '#ff0000', target: '#00ff00' });
  assert.equal(result.changed, 1);
  assert.deepEqual(object.fill.toObject().colorStops.map((stop: any) => stop.color), ['#00ff00', '#0000ff']);
});

test('palette remaps design colors and background, and invalid palettes are rejected', () => {
  const object = fakeObject('rect', { fill: '#111111', stroke: '#eeeeee' });
  const result = applyDesignPalette([object], ['#ff0000', '#0000ff'], '#ffffff');
  assert.equal(result.invalid, false);
  assert.deepEqual([object.fill, object.stroke, result.background], ['#ff0000', '#0000ff', '#ff0000']);
  assert.equal(applyDesignPalette([object], ['#fff']).invalid, true);
});

test('auto layout positions objects in horizontal, vertical and grid flows with validated gaps', () => {
  const objects = [
    fakeObject('rect', { left: 100, top: 80, width: 40, height: 20 }),
    fakeObject('circle', { left: 20, top: 20, width: 30, height: 60 }),
    fakeObject('triangle', { left: 50, top: 100, width: 20, height: 30 }),
  ];
  autoLayoutSelection(fakeCanvas(objects), { direction: 'horizontal', gap: 24 });
  assert.deepEqual(objects.map((object) => [object.left, object.top]), [[118, 40], [20, 20], [74, 35]]);
  autoLayoutSelection(fakeCanvas(objects), { direction: 'vertical', gap: 10 });
  const vertical = objects.map((object) => object.getBoundingRect());
  assert.equal(vertical[1].left, vertical[0].left + (Math.max(...vertical.map((box) => box.width)) - vertical[1].width) / 2);
  assert.throws(() => autoLayoutSelection(fakeCanvas(objects), { direction: 'grid', gap: -1, columns: 2 }), /Gap/);
  assert.throws(() => autoLayoutSelection(fakeCanvas(objects.slice(0, 1)), { direction: 'horizontal', gap: 8 }), /Select/);
});

test('responsive anchors preserve edge distances, center offsets and stretch size across canvas dimensions', () => {
  const object = fakeObject('rect', { left: 700, top: 100, width: 50, height: 40 });
  assert.equal(setResponsiveConstraints([object], 800, 600, 'right', 'center'), 1);
  assert.equal(applyResponsiveConstraints([object], 1000, 800), 1);
  assert.deepEqual([object.left, object.top, object.width], [900, 200, 50]);
  assert.equal(clearResponsiveConstraints([object]), 1);
  assert.equal(object.responsiveConstraints, undefined);

  const stretch = fakeObject('rect', { left: 100, top: 80, width: 200, height: 100 });
  setResponsiveConstraints([stretch], 800, 600, 'stretch', 'stretch');
  assert.equal(applyResponsiveConstraints([stretch], 1000, 800), 1);
  assert.deepEqual([stretch.left, stretch.top, stretch.getBoundingRect().width, stretch.getBoundingRect().height], [100, 80, 400, 300]);
});

test('reusable component storage normalizes geometry, validates resource URLs and enforces the library limit', () => {
  const object = fakeObject('rect', { left: 120, top: 90, fill: '#123456' });
  object.toObject = () => ({ type: 'rect', left: object.left, top: object.top, width: object.width, height: object.height, fill: object.fill });
  const component = createReusableComponent('  Badge  ', [object], { left: 100, top: 80, width: 60, height: 40 }, 123, 'badge-1');
  assert.equal(component.name, 'Badge');
  assert.deepEqual([component.objects[0].left, component.objects[0].top], [20, 10]);
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  persistComponentLibrary([component], storage);
  assert.equal(loadComponentLibrary(storage)[0].id, 'badge-1');
  assert.throws(() => createReusableComponent('bad', [{ type: 'image', src: 'javascript:alert(1)', toObject: () => ({ type: 'image', src: 'javascript:alert(1)' }) }], { left: 0, top: 0, width: 10, height: 10 }), /Invalid component/);
  assert.throws(() => persistComponentLibrary(Array.from({ length: 31 }, (_, index) => ({ ...component, id: `id-${index}` })), storage), /limit/);
});
