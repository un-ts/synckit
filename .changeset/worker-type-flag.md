---
"synckit": patch
---

Preserve type stripping in workers when `NODE_OPTIONS` disables it but the parent process enables it via a CLI flag, and respect type flags inherited from `NODE_OPTIONS` instead of overriding them.

Also treat an unset `SYNCKIT_EXEC_ARGV` as an empty list instead of passing an empty argument to the worker.
