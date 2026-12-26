---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--import` and `--experimental-transform-types` support instead of version-only checks. This enables `--import` on Node 18.19+ (Node 18.18 keeps the loader fallback because its runner modules rely on `module.register`) and avoids using the transform flag on Node 26+, where it was removed.
