---
"synckit": patch
---

Read worker options and the environment variables that supply their defaults (`SYNCKIT_*`, `NODE_OPTIONS`) from own properties only. A polluted `Object.prototype.execArgv` or `SYNCKIT_EXEC_ARGV` could otherwise supply the worker's `execArgv`, preloading arbitrary code through the `Worker` constructor (CWE-1321).
