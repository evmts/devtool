# Review: cdb012b

**Commit:** cdb012b3beea22f29c89d573aa7df23932304353
**Message:** 📝 docs: update project documentation
**Date:** 2026-01-09 02:20:42 UTC

## Feedback

The E2E changes massively weaken coverage: many tests now only assert `body`/`heading` visibility, so they’ll pass even if the core feature is broken (e.g., explorer detail, userop hash display, offline indicators, simulation form behavior). Please restore targeted assertions for the actual UI elements/behaviors those tests are meant to validate, or split into smoke vs. functional tests so we don’t lose regression protection.
