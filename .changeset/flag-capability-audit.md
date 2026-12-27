---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--experimental-transform-types` availability, so Node 26 — where the flag was removed — falls back to strip types. Keep `IMPORT_FLAG_SUPPORTED` to Node flag availability and use `--import` for SWC/TSX when Node supports both `--import` and `module.register`, falling back to `--loader` otherwise. Align `.mts` runner validation with the supported TSX modes and `MTS_SUPPORTED`, and report a missing TypeScript runner with the explicit no-runner error. Detect `module.register` directly rather than inferring it from Node versions, so Node 19.x and 20.0–20.5 are not reported as supporting it. The now-unused `TRANSFORM_TYPES_NODE_VERSION` constant was removed.
