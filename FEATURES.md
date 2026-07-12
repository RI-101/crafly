# Craftly feature guide

## Product overview

Craftly is a browser-only visual design studio. Projects autosave to `localStorage`; uploaded images and project data never leave the browser. The app has a template-discovery home page and a multi-page editor.

## Editor capabilities

- Direct manipulation: select, multi-select, move, resize, rotate, duplicate, lock, align, reorder and delete elements.
- Contextual editing: a floating elevated toolbar appears only for the active selection and changes its controls for text, images, shapes, lines, drawings, graphics and multiple selections.
- Smart layout: page-edge and center snapping guides, fit-to-screen zoom and keyboard nudging.
- Text: editable text boxes, headings, subheadings, body styles, font pairings, font family, size, color, weight, italic, underline, case, alignment, bullets, letter spacing and line height.
- Elements: lines, arrows, 22 geometric shapes, editable SVG illustrations, stickers and generated photo materials.
- Generated element pipeline: one prompt creates a coordinated four-item sprite sheet, the browser cuts it into individual transparent assets, and only user-chosen options enter the persistent IndexedDB library.
- Asset imports: PNG, JPEG, WebP and SVG files up to 5 MB can be added to the reusable library; imported SVG is treated as an image instead of executable markup.
- Backgrounds: solid colors, curated gradients, grid paper and full-canvas photo backgrounds.
- Charts: editable bar, donut and line charts plus stat cards.
- Image tools: brightness, contrast, saturation and blur controls; one-click auto enhance; local U2Net subject segmentation with a color-removal fallback; four-part layer splitting; phone and laptop mockups.
- Brand kit: reusable brand colors, typography and wordmark.
- Drawing: pen, marker and highlighter strokes that become editable canvas elements.
- Uploads: multi-file image upload and drag-and-drop. Files are embedded locally.
- Pages: add, duplicate, reorder and delete pages; add presenter notes and enter presentation mode.
- History and persistence: undo/redo history and automatic local saving.
- Export: PNG or JPG, current page or all pages, with 1× and 2× resolution. Curated linear-gradient backgrounds are reproduced during canvas export.
- Keyboard: undo/redo, copy/paste, duplicate, delete, select all, escape, arrow-key nudge and shift-arrow larger nudge.

## Content architecture

- `js/data.js`: fonts, palettes, design sizes, editable SVG materials, generated photos, backgrounds and templates.
- `js/render.js`: shared renderer used by canvas elements and template previews.
- `js/editor.js`: document state, history, autosave, editor panels, interactions and export.
- `css/editor.css`: editor chrome, drawer collections, canvas and responsive layouts.

## Adding material

Add editable illustrations to `GRAPHICS` with a unique name and an SVG using `viewBox="0 0 100 100"`. Add a background to `BACKGROUNDS` with a name and CSS color or gradient. Assets should be original or properly licensed; do not add Canva-owned templates or graphics.

## Storage notes

Projects use the `craftly:projects` local-storage key and retain up to 40 saved designs. Clearing site data removes them. There is no account sync or backend collaboration layer.

Chosen generated assets use the `craftly-assets` IndexedDB database. Each record stores its batch, prompt, provider model, creation time, dimensions and origin. Unselected generation drafts are not persisted.

## Generation server

Run `server.py` with `OPENAI_API_KEY` set to enable `/api/generate-elements`. The key never reaches browser JavaScript. The endpoint validates prompt length, caps request bodies, rate-limits by client address and returns no-store responses. `OPENAI_IMAGE_MODEL` defaults to `gpt-image-2` and can be pinned through the environment.

## Current limitations

- Charts are generated as editable visual elements rather than spreadsheet-bound data widgets.
- Background removal uses a vendored U2Netp model through ONNX Runtime Web. It runs locally and falls back to corner-color removal when WebAssembly inference is unavailable.
- Complex CSS patterns use a solid-color fallback in raster export; curated linear gradients export natively.
- Uploaded images are stored inside project JSON, so very large uploads can reach browser storage limits.
