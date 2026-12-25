import assert from 'node:assert/strict';
import test from 'node:test';
import { appendComposedText, composedGlyphCharacter } from '../core/compose';
import type { GlyphEntry } from '../core/glyphIndex';

const entry = (name: string, unicode: number | null, forms: Partial<Record<'initial' | 'medial' | 'final' | 'isolated', string>> = {}): GlyphEntry => ({
  name,
  unicode,
  label: unicode == null ? name : String.fromCodePoint(unicode),
  unicodeHex: unicode == null ? '—' : `U+${unicode.toString(16).toUpperCase()}`,
  script: unicode != null && unicode >= 0x0600 && unicode <= 0x06ff ? 'arabic' : 'latin',
  category: 'letter',
  points: 1,
  commandCount: 1,
  advance: 500,
  forms,
});

test('word composition keeps one text run and sentence composition starts a new line', () => {
  assert.equal(appendComposedText('بسم', 'الله', 'word'), 'بسم الله');
  assert.equal(appendComposedText('بسم ', 'الله', 'word'), 'بسم الله');
  assert.equal(appendComposedText('بسم الله', 'الرحمن', 'sentence'), 'بسم الله\nالرحمن');
  assert.equal(appendComposedText('', 'كلمة', 'sentence'), 'كلمة');
  assert.equal(appendComposedText('بسم', '   ', 'word'), 'بسم');
});

test('selected Arabic forms resolve to their base character, not presentation forms', () => {
  const base = entry('uni0628', 0x0628, { initial: 'uniFE8F', medial: 'uniFE90' });
  assert.equal(composedGlyphCharacter([base], 'uniFE90'), 'ب');
  assert.equal(composedGlyphCharacter([base], 'uni0628'), 'ب');
  assert.equal(composedGlyphCharacter([entry('uniFE8F', 0xfe8f)], 'uniFE8F'), null);
  assert.equal(composedGlyphCharacter([entry('A', 0x41)], 'A'), 'A');
  assert.equal(composedGlyphCharacter([base], null), null);
});
