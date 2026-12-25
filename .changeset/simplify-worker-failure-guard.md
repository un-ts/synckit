---
"synckit": patch
---

Stop a worker when it hits an uncaught exception or unhandled rejection instead of trying to keep it serving, so later calls never wait on a worker that can no longer be trusted.
