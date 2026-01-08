# Review: 94fecf6

**Commit:** 94fecf6e66a6b493ccd67d2f3b0b98505c3f0be4
**Message:** feat(shared): add common branded types for Ethereum primitives
**Date:** 2026-01-08 08:48:16 UTC

## Feedback

- `isHex` only checks `startsWith('0x')`; it accepts non-hex characters and odd-length strings. This makes `isAddress`/`isHash` pass values like `0xZZ...`. Add a hex regex (e.g., `/^0x[0-9a-fA-F]+$/`) and enforce even-length.
- `toChainId`/`toBlockNumber`/`toTimestamp` blindly cast without range checks. If these are meant to be safe constructors, validate non-negative integers (and optionally max bounds) or rename to `asChainId` to signal no validation.
