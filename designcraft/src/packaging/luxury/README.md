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
8. Butterfly-style tapered wings and attached side panels.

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
`npm run lint`, `npm run test:designcraft` (130 passing unit tests, including 12 luxury tests), `npx vite build` (existing chunk-size warning), and six dedicated luxury browser tests covering all eight WebGL constructions/openings, independent face branding/logo upload, dimensions/materials, persistence/import safety, PNG/ZIP export, editable native-face creation, keyboard dismissal/focus restoration and mobile layout. Three existing packaging regression cases cover physical SVG/PDF, native carton reopening, and studio navigation/filters/editor. An outdated existing regression selector was updated to account for navigation-button descriptive text. The full Designcraft browser suite has not been rerun for this addition.
