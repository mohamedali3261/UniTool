import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPE_CATEGORIES, SHAPES_CATALOG } from '../src/data/shapesCatalog';

const categoryIds = new Set(SHAPE_CATEGORIES.map((category) => category.id));

test('shape library entries have unique ids, searchable names, valid categories and an insertable vector definition', () => {
  const ids = new Set<string>();
  for (const shape of SHAPES_CATALOG) {
    assert.ok(shape.id.trim(), 'shape id must not be empty');
    assert.ok(!ids.has(shape.id), `duplicate shape id: ${shape.id}`);
    ids.add(shape.id);
    assert.ok(shape.name.trim(), `${shape.id} needs an English name`);
    assert.ok(shape.nameAr.trim(), `${shape.id} needs an Arabic name`);
    assert.ok(categoryIds.has(shape.category), `${shape.id} has an unknown category: ${shape.category}`);
    assert.ok(['path', 'rect', 'circle', 'triangle', 'polygon', 'star', 'badge', 'arrow'].includes(shape.type));

    if (shape.type === 'path' || shape.svgPath) {
      assert.ok(shape.svgPath?.trim(), `${shape.id} needs a non-empty SVG path`);
      const viewBox = (shape.viewBox || '0 0 200 200').trim().split(/[\s,]+/).map(Number);
      assert.equal(viewBox.length, 4, `${shape.id} has a malformed viewBox`);
      assert.ok(viewBox.every(Number.isFinite), `${shape.id} has non-finite viewBox values`);
      assert.ok(viewBox[2] > 0 && viewBox[3] > 0, `${shape.id} has an empty viewBox`);
    } else if (shape.type === 'polygon') {
      assert.ok((shape.points?.length || 0) >= 3, `${shape.id} needs at least three polygon points`);
      assert.ok(shape.points!.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)), `${shape.id} has invalid polygon points`);
    } else if (['rect', 'circle', 'triangle', 'star', 'badge', 'arrow'].includes(shape.type)) {
      assert.ok(Number.isFinite(shape.defaultWidth ?? 1) && Number.isFinite(shape.defaultHeight ?? 1));
    }
  }
  assert.ok(ids.size >= 90, 'library should continue to contain its expanded catalog');
});
