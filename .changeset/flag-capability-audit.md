---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--experimental-transform-types` availability, so Node 26 — where the flag was removed — falls back to strip types. Require the runtime flag and the existing Node 20.6+ floor for `--import`; Node 18.19 was verified to fail for TSX/SWC `.ts` workers. Correct `MODULE_REGISTER_SUPPORTED` so Node 19.x and 20.0–20.5 are not reported as supporting `module.register`. The now-unused `TRANSFORM_TYPES_NODE_VERSION` constant was removed.
