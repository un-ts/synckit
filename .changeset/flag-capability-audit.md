---
"synckit": patch
---

Use Node's `process.allowedNodeEnvironmentFlags` to confirm `--import` and `--experimental-transform-types` availability. Keep the existing Node 20.6+ floor for `--import` because runner integration on Node 18.19 is not verified, and correct `MODULE_REGISTER_SUPPORTED` so Node 19.x and 20.0–20.5 are not reported as supporting `module.register`. Avoid using the transform flag on Node 26+, where it was removed, and remove the now-unused `TRANSFORM_TYPES_NODE_VERSION` constant.
