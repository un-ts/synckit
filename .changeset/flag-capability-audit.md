---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--experimental-transform-types` availability, so Node 26 — where the flag was removed — falls back to `--experimental-strip-types`. The now-unused `TRANSFORM_TYPES_NODE_VERSION` constant was removed.
