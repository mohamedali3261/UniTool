# Rigid-box concept designer

Entry: **مصمم الجرافيك → تصميم العلب → قوالب العلب الجاهزة → الهدايا · علب صلبة ومميزة**, or `/designcraft.html#packaging`.

## Catalog and live cards
Eight constructions share the existing ready-box catalog card shell: hexagonal lift-off, magnetic book, round tube, double doors, drawer, presentation chest, wood-style hinged case, and perfume book-wrap with triangular flap. There is no separate perfume-wrap section or duplicate palette cards. The wrap opens with the classic palette; classic/emerald/ivory remain choices **inside** its designer without discarding text or layers.

Cards render the actual procedural geometry and artwork used in the designer, not SVG stand-ins or photographs of manufactured products. A single shared offscreen WebGL renderer draws low-resolution canvases. Models initialize only when visible. Hover or keyboard focus animates articulation and viewpoint, at a capped frame rate; leaving, scrolling out, hidden documents and reduced-motion preferences stop animation. Models, textures and the shared renderer are disposed on teardown. A text fallback remains if WebGL fails.

## Editing
- Nominal dimensions 40–400 mm; board thickness 1–5 mm; material, lining, accent, finish, pattern and insert options.
- Independent front, lid, side, inside, back, bottom and other-side artwork. On circular/hex constructions, front/back are portions of the upper wrap and side is the base band; there is no separate other-side control. Bottom/lid dimensions use the diameter. These remain illustrative texture mappings, not engineering wrap templates.
- Brand, subtitle, raster logo and normalized branding position/scale on each face.
- Full-face solid or two-color linear-gradient fill, with angle control. An explicit fill replaces the procedural grain/pattern/border over the entire face while preserving text, logos and layers. Select **الظهر / Back** to color the rear alone. Apply-to-all copies the fill to all logical faces.
- Up to twelve additional text, raster image, rectangle or ellipse layers per face. Select/position, width, height/font size, rotation, color, opacity, duplicate, reorder and delete. Clicking the face positions the selected layer; choosing base branding returns to logo positioning. These are a bounded artwork editor, not arbitrary geometry sculpting or a full vector illustration suite.
- PNG/JPEG/WebP input, maximum 10 MB per uploaded image, resampled to 640px maximum and 700,000 data-URL characters. No SVG/HTML execution or arbitrary remote URLs.
- Autosaved local last design and portable JSON import/export. Legacy four-face projects acquire empty back/base/other-side faces; old `wings` projects migrate to `perfume-wrap`. Invalid imports leave the active design unchanged. JSON imports are limited to 20 MB.
- Modal keyboard focus trap, Escape and focus restoration. Latest changes flush on close. Saved-perfume resume retains edits; a fresh wrap card intentionally starts from the classic palette.

## Preview and exports
Opening and exploded assembly update object transforms instead of regenerating geometry/artwork or resetting the camera every slider event. Artwork edits are briefly coalesced before rebuilding preview textures. Explode and Reassemble are illustrative assembly views, not flat cutting patterns.

2048×2048 scene PNG; ZIP of seven face rasters and project JSON; selected face copied into the native graphic editor with background raster and individually editable branding and added layers. The native editor copy is independent: there is **no reverse synchronization** to this concept workflow.

Nominal dimensions, procedural materials and opening mechanisms are not physical fit/collision validation, photoreal manufactured-product photography, production-certified dielines, CMYK/PDF-X, print-DPI certification, foil separations, magnet specifications or manufacturer allowances. Prototype boards, wraps, bottle cavities and hardware with a manufacturer. Existing carton dieline/print workflows remain separate and unchanged.

## Modules and checks
`LuxuryEntry.tsx`, `LuxuryCardPreview.tsx`, `cardRenderer.ts`, `LuxuryStudio.tsx`, `FaceBackground.tsx`, `FaceLayers.tsx`, `layers.ts`, `model.ts`, `artwork.ts`, `mesh.ts`, `perfumeWrapMesh.ts`, `motion.ts` and `LuxuryPreview.tsx` separate catalog, artwork, geometry and runtime responsibilities.

TypeScript, 145 unit tests, ten dedicated luxury browser tests and production build pass. Browser coverage includes all mechanisms, exploded reassembly, uploads/branding, old/new persistence, seven-face ZIP, scene PNG, native face-copy, mobile, filtering, real card rendering, hover/reduced-motion behavior and rear fills/layers. The full Designcraft browser suite was not rerun. Build retains the existing large-chunk warning.
