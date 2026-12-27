---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to detect `--experimental-transform-types` availability, so Node 26 — where the flag was removed — falls back to strip types. Keep `IMPORT_FLAG_SUPPORTED` to flag availability and let each runner choose `--import` or `--loader`: SWC uses the import entry where `module.register` exists (Node 18.19.x and 20.6+), while TSX uses it where its synchronous `registerHooks` path is supported (Node 22.22.3+ on 22.x, 24.11.1+ on 24.x, and 25.1+). Align `.mts` runner validation with that TSX support, so TSX `.mts` workers work on the supported Node lines instead of being rejected. Align OXC/SWC `.mts` validation with `MTS_SUPPORTED`, and report a missing TypeScript runner with the explicit no-runner error. Detect `module.register` directly rather than inferring it from Node versions, so Node 19.x and 20.0–20.5 are not reported as supporting it. The now-unused `TRANSFORM_TYPES_NODE_VERSION` constant was removed.
