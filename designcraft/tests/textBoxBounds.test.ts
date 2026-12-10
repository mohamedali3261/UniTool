import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fitTextboxObjectToContent,
  fitTextBoxWidthToContent,
} from '../src/utils/textBoxBounds';

const options = {
  fontFamily: 'Cairo',
  fontSize: 40,
  fontWeight: 700,
  maxWidth: 600,
};

test('text box width fits the widest rendered line with a small handle-safe margin', () => {
  const widths: Record<string, number> = {
    'عنوان قصير': 180,
    'سطر أطول': 280,
  };
  const width = fitTextBoxWidthToContent(
    { ...options, text: 'عنوان قصير\nسطر أطول' },
    (line) => widths[line] ?? 0,
  );

  assert.equal(width, 288);
  assert.ok(width < options.maxWidth / 2);
});

test('text box keeps its wrapping width when any source line exceeds that width', () => {
  const width = fitTextBoxWidthToContent(
    { ...options, maxWidth: 200, text: 'A line that must wrap' },
    (line) => line.length * 12,
  );

  assert.equal(width, 200);
});

test('typography edits refit an oversized centered textbox without moving its anchor', () => {
  const object: any = {
    type: 'textbox',
    originX: 'center',
    textAlign: 'center',
    text: 'عنوان قصير\nسطر أطول',
    fontFamily: 'Cairo',
    fontSize: 40,
    fontWeight: 700,
    width: 600,
    styles: {},
    charSpacing: 0,
    set(key: string, value: unknown) { this[key] = value; },
    initDimensions() { this.initialized = true; },
    setCoords() { this.coordsUpdated = true; },
  };
  const widths: Record<string, number> = { 'عنوان قصير': 180, 'سطر أطول': 280 };

  assert.equal(
    fitTextboxObjectToContent(object, (line) => widths[line] ?? 0),
    true,
  );
  assert.equal(object.width, 288);
  assert.equal(object.initialized, true);
  assert.equal(object.coordsUpdated, true);

  object.textAlign = 'left';
  object.width = 600;
  assert.equal(
    fitTextboxObjectToContent(object, (line) => widths[line] ?? 0),
    false,
    'left-aligned boxes retain their anchor and wrapping width',
  );
});

test('empty text and invalid measurements do not collapse a text box', () => {
  assert.equal(
    fitTextBoxWidthToContent({ ...options, text: '   ' }, () => 0),
    options.maxWidth,
  );
  assert.equal(
    fitTextBoxWidthToContent({ ...options, text: 'Hello' }, () => Number.NaN),
    options.maxWidth,
  );
});
