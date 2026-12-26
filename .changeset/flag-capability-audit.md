---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--import` and `--experimental-transform-types` support instead of version-only checks. This enables `--import` on Node 18.19.x and 20.6+ (18.18, 19.x and 20.0–20.5 keep the loader fallback because they lack `module.register`) and avoids using the transform flag on Node 26+, where it was removed. The now-unused `TRANSFORM_TYPES_NODE_VERSION` constant was removed.
