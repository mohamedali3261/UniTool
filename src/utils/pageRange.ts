/* Pure helpers (no PDF.js import) so they can be unit-tested. */

/** Parse "1-3, 5, 8-10" against a 1-based page count. Returns sorted unique page numbers. */
export const parsePageRange = (input: string, total: number): { pages: number[] } | { error: 'empty' | 'invalid' } => {
  const cleaned = input.trim();
  if (!cleaned) return { error: 'empty' };
  const set = new Set<number>();
  for (const raw of cleaned.split(/[,،;\s]+/).filter(Boolean)) {
    const m = raw.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!m) return { error: 'invalid' };
    const from = parseInt(m[1], 10);
    const to = m[2] ? parseInt(m[2], 10) : from;
    if (from < 1 || to < from || to > total) return { error: 'invalid' };
    for (let n = from; n <= to; n++) set.add(n);
  }
  return { pages: [...set].sort((a, b) => a - b) };
};

/** Make file names unique inside one ZIP. */
export const uniqueName = (name: string, used: Set<string>) => {
  let candidate = name;
  let i = 2;
  while (used.has(candidate)) {
    const dot = name.lastIndexOf('.');
    candidate = dot > 0 ? `${name.slice(0, dot)}-${i}${name.slice(dot)}` : `${name}-${i}`;
    i++;
  }
  used.add(candidate);
  return candidate;
};

