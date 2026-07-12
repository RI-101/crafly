# Third-party component inventory

Craftly vendors dependencies instead of loading mutable `latest` CDN URLs. This keeps builds reproducible and prevents an upstream release from changing production behavior unexpectedly.

## Runtime dependencies

### @bunnio/rembg-web 1.0.2

- Source: https://github.com/bunn-io/rembg-web
- License: MIT; the complete license is retained at `vendor/rembg/LICENSE`.
- Purpose: browser-local image segmentation and transparent PNG generation.
- Vendored file: `vendor/rembg/rembg-web-1.0.2.min.js`.
- Model: `models/u2netp.onnx`, from the repository's `base-models` GitHub release.
- Model SHA-256: `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`.

### ONNX Runtime Web 1.23.0

- Source: https://github.com/microsoft/onnxruntime
- License: MIT; the complete license is retained at `vendor/onnx/LICENSE`.
- Purpose: WebAssembly inference runtime used by `rembg-web`.
- Vendored files: `vendor/onnx/ort-wasm-1.23.0.min.js`, `vendor/onnx/ort-wasm-simd-threaded.mjs`, and `vendor/onnx/ort-wasm-simd-threaded.wasm`.

## Evaluated but not integrated

### Fabric.js 7

MIT-licensed and mature, with transforms, serialization, filters and SVG support. Adopting it would require migrating the complete canvas renderer and document model. It is a strong candidate for a planned rendering-engine rewrite, not a safe incremental dependency.

### Konva.js

MIT-licensed and actively maintained. It offers layer-backed rendering, transforms, filters and high-quality export. Like Fabric, using it properly requires an intentional renderer migration.

### Polotno SDK

A complete editor framework, but it introduces SDK licensing and would replace most of Craftly rather than extend it. It was not integrated.

### IMG.LY background-removal-js

Technically mature, but the open-source distribution is AGPL. It was rejected to avoid imposing AGPL requirements on the whole application. The MIT-licensed `rembg-web` implementation was selected instead.

### miniPaint and TUI Image Editor

miniPaint is a capable standalone editor, but embedding it would create a second editor and duplicate Craftly's state model. TUI Image Editor showed weaker recent maintenance signals. Neither was copied.

## Upgrade policy

Before updating a vendored component: review its release notes and license, download an exact version, verify the published digest or package integrity, retain the license, run the editor's interaction checks, and update this inventory.
