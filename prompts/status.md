# Prompts Status

Only incomplete items listed. When done, remove from this file (don't check off).

## Currently Active

- **18-e2e-tests**: Verification and Review phases remaining
  - Pre-flight: needs JSON_RPC_URL, INDEX_SUPPLY_API_KEY

## Pre-flight Blockers

- **13-app-tevm-worker**: Pre-flight incomplete (JSON_RPC_URL, AUTH_SECRET)
- **17-app-userop**: Pre-flight incomplete (INDEX_SUPPLY_API_KEY)

## Pending (Web App Polish)

- 19-polish
- 20-ux-design-system
- 21-ux-components-core
- 22-ux-simulation-input
- 23-ux-simulation-results
- 24-ux-accessibility
- 26-debugger-sourcemap-solc

## Pending (TUI Track)

TUI is parallel to web app - for rapid prototyping.

- 27-tui-setup
- 28-tui-explorer
- 29-tui-tx-detail
- 30-tui-debugger
- 31-tui-simulation
- 32-tui-address
- 33-tui-userop

## Notes

- TUI track can run in parallel with web app polish
- UX prompts (20-24) depend on each other sequentially
- 26-debugger-sourcemap-solc is independent (solc in SW)
- All prompts 00-17 + 25 are complete
