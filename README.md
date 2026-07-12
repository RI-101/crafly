# Craftly

A browser-only visual design studio with templates, multi-page editing, direct manipulation, rich text, editable vector materials, charts, drawing, uploads, device mockups, local background removal, presentation mode, autosave and PNG/JPG export.

## Run locally

```bash
export OPENAI_API_KEY="your-key" # optional; enables element generation
python3 server.py
```

Open `http://localhost:4173`.

No build step is required. Projects and uploaded images stay in browser storage. The small Python server keeps API credentials off the client and proxies element-generation requests.

## Documentation

- [Product and design principles](PRODUCT.md)
- [Feature guide and architecture](FEATURES.md)
- [Open-source research](OPEN_SOURCE_RESEARCH.md)
- [Third-party licenses and dependency inventory](THIRD_PARTY.md)

## Important storage note

Craftly stores projects under the `craftly:projects` local-storage key. Clearing site data removes saved projects. Large embedded uploads may reach browser storage limits.
