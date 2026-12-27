---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--experimental-transform-types` availability, so Node 26 — where the flag was removed — falls back to strip types. Keep `IMPORT_FLAG_SUPPORTED` to Node flag availability and use `--import` for SWC/TSX when Node supports both `--import` and `module.register`, falling back to `--loader` otherwise. Remove runner-specific `.mts`/`.cts` compatibility checks so third-party runners report their own errors, while still reporting a missing TypeScript runner explicitly. Detect `module.register` directly rather than inferring it from Node versions, so Node 19.x and 20.0–20.5 are not reported as supporting it. The now-unused `TRANSFORM_TYPES_NODE_VERSION`, `TS_ESM_PARTIAL_SUPPORTED`, and `MTS_SUPPORTED` constants were removed.
