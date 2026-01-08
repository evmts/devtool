# Review: fe9adc1

**Commit:** fe9adc1c2fcb0506a452d8501681e59a5a9bab96
**Message:** fix(worker-metrics): enforce body size limit without Content-Length header
**Date:** 2026-01-08 10:01:37 UTC

## Feedback

Body size check uses `bodyText.length`, which counts UTF-16 code units, not bytes. With multibyte UTF-8, this undercounts and can allow payloads over `MAX_BODY_SIZE` bytes. Use byte length (`new TextEncoder().encode(bodyText).length`) or stream/ArrayBuffer size to enforce bytes.
