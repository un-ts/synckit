---
"synckit": patch
---

**Potential breaking change:** Remove the `globalShims` option, the `SYNCKIT_GLOBAL_SHIMS` environment variable, and the `GlobalShim` type. Use Node.js native `--require` or `--import` preloads instead. For TypeScript workers that rely on synckit's automatic runner registration, put the shim and the runner's preload flag in `execArgv` to keep preloads worker-local, or set the shim in `NODE_OPTIONS` (which also applies to the host and other inheriting workers).
