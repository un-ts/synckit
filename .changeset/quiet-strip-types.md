---
"synckit": patch
---

Recognize Node's stable `--no-strip-types` flag in addition to `--no-experimental-strip-types` when detecting disabled type stripping, and honor the last type-stripping flag when enabling and disabling flags are combined in `execArgv`.
