---
"synckit": patch
---

`.ts` workers no longer get `--experimental-transform-types` on Node `>=22.18 <23`, where type stripping is on by default (like on Node `>=23.6`), and `synckit` no longer adds a type flag when `execArgv` already includes one.

**Potential breaking change:** workers that use enums or other TypeScript features that type stripping doesn't support now need `--experimental-transform-types` in `execArgv` themselves. Feedback welcome.
