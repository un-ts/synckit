---
"synckit": patch
---

Match the selected runner's own `--import` specifier instead of any `--import` preload, so an unrelated preload no longer stops synckit from adding the TSX, SWC or OXC import, and an import the caller already gave in the `--import=specifier` form is no longer added twice.
