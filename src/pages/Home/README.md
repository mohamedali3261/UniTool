# UniTool homepage

The root `index.html` is a Vite entry for this standalone homepage. It does not load the tools application, designer, SVG editor, reader or video renderer until a visitor follows a link.

## Structure
- `index.tsx`: Arabic/English homepage, navigation, preferences and studio directory.
- `data.ts`: studio metadata and translated copy.
- `components/Artwork.tsx`: original SVG/CSS interface illustrations for each section.
- `components/TeacherBoardArt.tsx`: animated smartboard illustration for the Teacher Smartboard card.
- `components/HomeShapes.tsx` and `shapes.css`: clipped decorative geometry and ambient shape motion for the hero, journey chapters, directory, studio artwork, steps and closing CTA. Shapes are aria-hidden and never intercept input.
- `components/ToolDirectory.tsx`: keyboard-accessible search, categories, quick picks and the complete tool list.
- `home.css`: responsive styling and lightweight animations. Offscreen illustrations pause and reduced-motion is respected.
- `navbar.css`: Homepage-scoped hamburger panel styling—cards, icons, selected state, light/dark tokens and RTL alignment. Shared navigation styles are not changed.
- `motion-enhancements.css`: section-by-section entrances and ambient motion for the hero, journey, directory, studio artwork, steps and closing CTA. The same offscreen and reduced-motion safeguards apply.
- `section-motion.css`: purposeful section choreography—scroll-linked illustration depth, file gathering/export, result cascades, step connectors and footer motion. It complements rather than replaces the illustrations and respects pause/reduced motion.
- `shapes.css`: additional geometric shapes, hover micro-interactions and responsive/reduced-motion rules for the decorative shape layer.
- `assets/`: local Tajawal bold subsets and their OFL license. No external font request is needed.
- `tests/home.spec.ts`: links, directory coverage, search, preferences, keyboard behavior and responsive layout checks.

## Sources of truth
All site entry points live in `src/config/sitePages.ts`, also re-exported by the existing workspace Header for compatibility. Tool links come from `src/pages/ToolsHome/data.ts` and open `/app.html#<toolId>`; the existing audio compression tool is now included in that catalog too. Do not advertise an unimplemented route in this directory.

The studio artwork is illustrative, not a screenshot or an embedded editor. Voice availability and API/network requirements are described without promising that every feature works offline.

## Check
```sh
npm run lint
npm run build
npm run test:home
```
The browser suite uses Playwright Chromium. For a custom installation, set `STUDIO_CHROMIUM_PATH`; for an already-running production preview set `HOME_QA_URL`. QA artifacts belong in `.cache`, `test-results` or other ignored directories, not in the homepage source.

## Motion-graphics hero and restored brand

The navbar/footer use the transparent `/UniTool_logo.png` lockup, with `/UniTool_logo_dark.png` for dark mode. `components/motion/` replaces the old static launcher with seven animated chapters, sourced from the canonical tool/studio metadata. Every one of the 31 tools, four studios and the Elements library appears in the film with a real link. Orbit paths, staggered entrances, floating cards and a graphic cursor animate using CSS. The chapter clock pauses offscreen, in background tabs, on hover/focus, or with reduced motion. Manual chapter buttons always work. `/` and Ctrl/Cmd+K focus the full tool directory below; it still provides complete search and filters.

## Scroll-directed homepage journey
`components/scroll/` adds eight full-width motion chapters, one for every non-home destination in `sitePages`: tools, PDF, sheets, design, video, SVG, logo design and audio reader. Each has its own SVG composition, real destination link, sticky presentation and reverse-scrollable choreography. The existing hero, original UniTool logo, searchable tool directory, studio cards, language toggle, links and footer are preserved. Directory/studio/how-to/closing sections also respond to scroll.

`useScrollMotion.ts` uses passive scroll events, one coalesced requestAnimationFrame and IntersectionObserver to update CSS variables only for nearby sections; no smooth-scroll replacement, wheel/touch interception, WebGL or external media is used. Reveals start at 80% of the viewport and finish at 35%, with the observer and illustration thresholds aligned so offscreen sections do not animate early. It disconnects observers/listeners on cleanup and suspends updates when hidden. Continuous loops are presentation-scoped: they pause whenever their section or artwork leaves the viewport (including pseudo-elements) and resume only while presented. Reduced-motion settles scenes into readable static states and also removes sticky scroll padding. Short landscape screens use normal-flow chapters. These are visual introductions to the real workspaces, not embedded functioning editors.

`scroll-motion.spec.ts` checks all eight actual links, scroll-progress changes and deterministic reverse scroll, 390/768px layouts, pause and live reduced-motion changes. `home.spec.ts` retains link/search/language/navigation and 320–1440px overflow coverage. Screenshots are generated under ignored `test-results/`; no physical-device performance certification is implied.
