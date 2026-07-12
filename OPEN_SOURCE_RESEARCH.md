# Open-source editor research

Research date: 2026-07-12

## Decision summary

Craftly should evolve incrementally around its existing JSON document model. A canvas-engine migration may eventually be valuable, but mixing two renderers now would create inconsistent selection, export, history and text behavior. The first adopted external component is therefore a self-contained image-processing capability: local subject segmentation.

## Community signals

GitHub and Reddit discussions consistently surface Fabric.js and Konva.js as the common foundations for browser design tools. Reported production challenges are less about drawing rectangles and more about canvas performance, multilingual font rendering, undo history, lazy page rendering and reliable export. Those findings support improving the document engine and test coverage before adding more decorative content.

Useful references:

- Fabric.js repository: https://github.com/fabricjs/fabric.js
- Konva architecture and capabilities: https://konvajs.org/docs/about.html
- Konva canvas-editor example: https://konvajs.org/docs/sandbox/Canvas_Editor.html
- rembg-web repository: https://github.com/bunn-io/rembg-web
- Reddit Fabric.js production experience: https://www.reddit.com/r/webdev/comments/1serohj/
- Reddit Canva-style editor discussion: https://www.reddit.com/r/webdev/comments/vywnb9/
- miniPaint repository: https://github.com/viliusle/miniPaint

## Adopted

### Local U2Netp background removal

`@bunnio/rembg-web` was selected because it is MIT-licensed, browser-native and can use a compact U2Netp model. Runtime, inference module and model are served locally. Image data is not transmitted.

## Recommended next milestones

1. Add a visible Layers panel with rename, hide, lock, reorder, group and blend-mode controls.
2. Add crop mode and clipping masks/frames to the document schema.
3. Add project import/export as versioned JSON before changing renderers.
4. Add lazy rendering for off-screen pages and benchmark documents with 500+ elements.
5. Add WebP and SVG export, plus a PDF export pipeline.
6. Add accessibility metadata and multilingual font coverage.
7. Evaluate a full Konva or Fabric migration in a separate prototype using real Craftly project fixtures.

## Rejected shortcuts

- Copying a complete Canva clone: uncertain maintenance, branding and asset licensing; it would replace the product rather than improve it.
- Loading packages from `latest` CDN URLs: non-reproducible and exposes production to upstream changes.
- AGPL background-removal packages: licensing could require releasing the entire connected application under AGPL.
- Embedding a second standalone editor such as miniPaint: duplicates state, history and export systems.
- Adding Fabric and Konva simultaneously: two scene graphs would increase bugs and bundle size without a clear ownership boundary.
