---
"synckit": patch
---

**Potential breaking change:** Remove the `globalShims` option, the `SYNCKIT_GLOBAL_SHIMS` environment variable, and the `GlobalShim` type. Use Node.js native `--require` or `--import` preloads instead. For TypeScript workers that rely on synckit's automatic runner registration, preload the shim through `NODE_OPTIONS` instead of `execArgv`, or add the runner's preload flag to `execArgv` yourself.
