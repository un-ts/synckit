---
"synckit": patch
---

**Potential breaking change:** Remove the `globalShims` option, the `SYNCKIT_GLOBAL_SHIMS` environment variable, and the `GlobalShim` type. Use Node.js native `--require` or `--import` preloads instead. For TypeScript workers that rely on automatic require-based runner registration (such as `ts-node/register`), preload the shim through `NODE_OPTIONS` instead of `execArgv`, or also add the runner require to `execArgv`.
