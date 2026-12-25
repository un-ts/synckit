---
"synckit": patch
---

Drop the dedicated handling for nested synckit workers, which is not a supported usage. Workers still get the load guard, PnP preloads, and the runtime fallback.
