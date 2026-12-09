import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { NAVBAR_HTML_ENTRIES, extractHomepagePreloader, sitePreloaderPlugin } from '../../scripts/sitePreloaderPlugin';
import { navbarSections } from '../components/navbarSections';

test('homepage preloader keeps only the single ring indicator around the logo image', () => {
  const { styleTag, bodyMarkup } = extractHomepagePreloader();

  assert.match(bodyMarkup, /class="hp-badge"/);
  assert.match(bodyMarkup, /class="hp-ring"/);
  assert.match(bodyMarkup, /class="hp-logo"/);
  assert.doesNotMatch(bodyMarkup, /hp-track|hp-fill/);
  assert.doesNotMatch(styleTag, /hp-track|hp-fill|hp-progress/);
});

test('sitePreloaderPlugin injects homepage preloader across every navbar page', () => {
  const navHrefs = new Set(
    navbarSections.flatMap((group) =>
      group.pages.map((page) => {
        const clean = page.href.replace(/^\/+/, '');
        return clean.endsWith('/') ? `${clean}index.html` : clean;
      }),
    ),
  );

  for (const entry of navHrefs) {
    assert.equal(NAVBAR_HTML_ENTRIES.has(entry), true, `Missing navbar entry ${entry}`);
  }

  const plugin = sitePreloaderPlugin();
  const hook = plugin.transformIndexHtml;
  const transform = !hook
    ? undefined
    : typeof hook === 'function'
      ? hook
      : 'handler' in hook
        ? hook.handler
        : hook.transform;
  assert.ok(transform);

  for (const entry of NAVBAR_HTML_ENTRIES) {
    const rawHtml = readFileSync(path.resolve(process.cwd(), entry), 'utf8');
    const transformed = transform.call({} as never, rawHtml, {
      path: `/${entry}`,
      filename: path.resolve(process.cwd(), entry),
    });
    const out = typeof transformed === 'string' ? transformed : rawHtml;

    assert.equal(
      (out.match(/id="home-preloader"/g) || []).length,
      1,
      `Expected exactly one #home-preloader in ${entry}`,
    );
    assert.equal(
      (out.match(/id="home-preloader-style"/g) || []).length,
      1,
      `Expected exactly one #home-preloader-style in ${entry}`,
    );
    assert.equal(
      (out.match(/class="hp-ring"/g) || []).length,
      1,
      `Expected single ring indicator in ${entry}`,
    );
    assert.doesNotMatch(out, /hp-track|hp-fill/, `Unexpected second progress bar in ${entry}`);
  }
});
