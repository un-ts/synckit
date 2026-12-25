---
"synckit": patch
---

**Potential breaking change:** Remove the `globalShims` option, the `SYNCKIT_GLOBAL_SHIMS` environment variable, and the `GlobalShim` type. Use Node.js native `--require` or `--import` preloads (for example via `execArgv` or `NODE_OPTIONS`) instead.
