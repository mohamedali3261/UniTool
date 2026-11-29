# Luxury rigid-box concept designer

Entry: **مصمم الجرافيك → تصميم العلب → علب العطور والهدايا الفاخرة**, or `/designcraft.html#packaging`. This adds an independent, lazy-loaded concept workflow alongside existing reverse-tuck and hinged carton dielines. It does not overload their geometry or manufacturing metadata.

## Eight constructions
1. Hexagonal lift-off sleeve, collar and shallow base.
2. Magnetic-style book cover and rear tray.
3. Cylindrical lift-off tube and base.
4. Double-door front with split front artwork.
5. Outer sleeve, sliding drawer and ribbon pull.
6. Presentation chest with independently hinged top and front flap.
7. Hinged wooden-style case.
8. Horizontal perfume book-wrap with light inner tray, independently hinged cover and triangular magnetic-style closure (in its own ready-made perfume section).

These are original procedural interpretations of the reference families, not replicas of branded products, licensed photogrammetry, or validated manufacturing assemblies. Default proportions differ by family and dimensions remain editable. Switching shape resets suggested dimensions/finish but retains face branding, logos and palette.

## Editing and persistence
- Nominal width/diameter, height, depth (40–400 mm), and board thickness (1–5 mm).
- Exterior, lining and accent colors; matte/satin/procedural wood; plain/lattice/botanical artwork.
- Front, lid/top, side/wrap and lining artwork. Each stores independent brand, subtitle, raster logo, normalized position and size. Curved constructions use circumference-based wrap dimensions and round lid dimensions. The tube/hex base band is the side artwork, and upper wrap is front artwork.
- Optional single/triple round-cavity inserts for rectangular structures. These are illustrative holes, not bottle-fit specifications. Round-base structures do not currently support inserts.
- Logo uploads restricted to raster PNG/JPEG/WebP, 10 MB input, resampled to at most 640px and 700,000 data-URL characters. No user SVG/HTML execution or external image URLs.
- The last design is autosaved locally (not a multi-project cloud library); a matching gallery family reopens it. Editable JSON import/export offers portable copies. Import validates size, structure, supported enums, colors, bounded numbers, text lengths and raster data URLs before changing state. Failed saves/imports report errors.
- Accessible modal with Escape, trapped Tab focus and restoration; responsive mobile form. WebGL failure leaves face editing/export available.

## Export and graphic-editor integration
- 2048×2048 scene PNG, with renderer dimensions/aspect restored afterward.
- ZIP of four raster face images plus editable project JSON and explicit production limitations. Texture resolution is limited to 1024px width / 2048px height while preserving aspect ratio. **These are not print-DPI-certified files.**
- Open the selected face as a separate native graphic-editor project: background/pattern raster plus editable brand/subtitle text and logo object. This is an independent artwork copy; edits in the general designer do not automatically return to this 3D state. Existing ordinary editor saves/exports apply to that copy.
- No rigid-board dielines, vector wrap separation, validated fold templates, CMYK/PDF-X, magnet hardware specifications, caliper/hinge compensation or physical collision/structural simulation. Opening is illustrative. Manufacturer must design/prototype the actual wraps, board pieces, bottle cavities, hinges and clearances. Gold is a preview color/material, not spot-foil production separation.

## Files
- `model.ts`: schema, starter proportions, dimensions, validation, safe raster loading.
- `mesh.ts`: eight original assemblies and resource cleanup.
- `artwork.ts`: procedural face textures and editable native-face conversion.
- `LuxuryPreview.tsx`: on-demand WebGL, orbit controls, resize handling, export and teardown.
- `LuxuryStudio.tsx`: form, per-face editing, state, export/import, accessibility.
- `LuxuryEntry.tsx`: eight-family gallery with lazy studio loading.
- `luxury.css`: scoped layout and mobile styles.

## Verification
`npm run lint`, `npm run test:designcraft` (134 passing unit tests, including 16 luxury/perfume tests), `npx vite build` (existing chunk-size warning), and seven dedicated luxury browser tests covering all eight WebGL constructions/openings, independent face branding/logo upload, dimensions/materials, persistence/import safety, PNG/ZIP export, editable native-face creation, keyboard dismissal/focus restoration and mobile layout. Three existing packaging regression cases cover physical SVG/PDF, native carton reopening, and studio navigation/filters/editor. An outdated existing regression selector was updated to account for navigation-button descriptive text. The full Designcraft browser suite has not been rerun for this addition.


## Ready-made perfume section / replacement of butterfly model
The packaging page now shows **قوالب عطور جاهزة** as its own section above the seven general rigid-box families. Three ready-to-customize palettes (patterned classic, emerald, ivory) initialize the same new `perfume-wrap` structure at 105 × 45 × 175 mm (width × height × depth), not three different constructions. They apply a patterned book cover, cream tray, single bottle-shaped cavity, triangular closure and an optional unbranded sample bottle. The cover and flap have separate pivots/opening rates. Cover artwork is visible on both sides, closure artwork maps to the triangle, side artwork maps to the spine. Interior dimensions remain nominal.

The old butterfly/wings model is no longer selectable or drawn. Old JSON/local projects with `kind: wings` migrate to `perfume-wrap`, preserving their dimensions, palette and artwork. New ready-template clicks intentionally create starter artwork; **Resume last saved perfume design** reopens the last local perfume project instead. Changes flush to local storage on modal close, including Escape.

Additional modules: `PerfumeReadyTemplates.tsx`, `perfumeReady.ts`, `perfumeWrapMesh.ts`. Thumbnails are original SVG illustrations, not the uploaded branded photograph. The construction is reference-inspired, not an exact engineering replica or a reproduction of the Abely brand. Existing manufacturing/export limitations still apply. Checks: 134 unit tests, seven luxury browser cases, TypeScript, production build and diff formatting; no claim that the entire Designcraft browser suite was rerun.
