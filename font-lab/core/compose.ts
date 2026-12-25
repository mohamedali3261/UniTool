/** Text composition helpers shared by the live preview and its tests. */
import type { GlyphEntry } from './glyphIndex';

export type PreviewScript = 'arabic' | 'latin';
export type CompositionMode = 'word' | 'sentence';

/**
 * Add a composed value without ever splitting the text into per-character
 * spans. Words stay on the current line; sentences start a new preview line.
 */
export function appendComposedText(current: string, value: string, mode: CompositionMode): string {
  const addition = value.trim();
  if (!addition) return current;
  if (mode === 'sentence') {
    const base = current.replace(/\s+$/, '');
    return base ? `${base}\n${addition}` : addition;
  }
  if (!current) return addition;
  return `${current}${/\s$/.test(current) ? '' : ' '}${addition}`;
}

/**
 * Resolve a selected glyph (including an Arabic positional form) back to its
 * base Unicode character. Presentation-form glyphs are intentionally not
 * inserted as characters: doing so would bypass normal Arabic shaping.
 */
export function composedGlyphCharacter(entries: GlyphEntry[], glyphName: string | null): string | null {
  if (!glyphName) return null;
  const entry = entries.find(
    (candidate) => candidate.name === glyphName || Object.values(candidate.forms).includes(glyphName),
  );
  if (!entry || entry.unicode == null) return null;
  const code = entry.unicode;
  if (code >= 0xfe70 && code <= 0xfeff) return null;
  try {
    return String.fromCodePoint(code);
  } catch {
    return null;
  }
}
