# Review: 92b0eda

**Commit:** 92b0edaed1c67a26cc0286fc3f59bffb716afa05
**Message:** feat(app): add input auto-detection library for simulation
**Date:** 2026-01-09 03:09:16 UTC

## Feedback

- High false positives in signed RLP detection: any hex starting with `0x01`/`0x02` or `0xf8`/`0xf9` is labeled `signed_rlp`, so raw calldata that happens to start with those bytes will be misclassified; consider validating RLP structure or add a stricter heuristic in `packages/app/src/lib/normalizeInput.ts`.
- Precision loss in `toBigInt` and `formatEth`: converting JSON-RPC numbers via `number` and then `BigInt` can silently lose precision for values >2^53; `formatEth` uses `Number(value)` which overflows for large values. Prefer `BigInt` everywhere and format using string/bigint math in `packages/app/src/lib/normalizeInput.ts`.
- `normalizeJsonRpcParams` silently ignores invalid hex strings: `toBigInt` will throw on non-numeric strings (e.g., `"0x"`), but errors are swallowed by detection; consider surfacing a parsing error in `packages/app/src/lib/normalizeInput.ts` when conversion fails.
