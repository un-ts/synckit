---
"synckit": patch
---

`.ts` workers no longer get `--experimental-transform-types` on Node `>=22.18 <23`, where type stripping is on by default (like on Node `>=23.6`). `synckit` also no longer adds a type flag when `execArgv` already includes `--experimental-strip-types` or `--experimental-transform-types`. On Node `>=22.7 <22.18` and `>=23 <23.6`, passing `--experimental-strip-types` now keeps strip-only mode, so add `--experimental-transform-types` if the worker needs TypeScript code generation.

**Potential breaking change:** workers that use enums or other TypeScript features that type stripping doesn't support now need `--experimental-transform-types` in `execArgv` on Node `>=22.18 <23`, and on Node `>=22.7 <22.18` and `>=23 <23.6` when `execArgv` already includes `--experimental-strip-types`. Feedback welcome.
