---
"synckit": patch
---

`.ts` workers no longer get `--experimental-transform-types` on Node `>=22.18 <23`, where type stripping is on by default (like on Node `>=23.6`). `synckit` also no longer adds a type flag when `execArgv` already includes `--experimental-strip-types` or `--experimental-transform-types`, so passing `--experimental-strip-types` on older Node versions keeps strip-only mode instead of adding the transform flag.

**Potential breaking change:** workers that use enums or other TypeScript features that type stripping doesn't support now need `--experimental-transform-types` in `execArgv`. Feedback welcome.
