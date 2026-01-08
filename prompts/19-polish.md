# 19 Polish & Performance

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] All previous phases completed with LGTM
- [ ] `ALCHEMY_API_KEY` exists in .dev.vars or environment
- [ ] `INDEX_SUPPLY_API_KEY` exists in .dev.vars or environment
- [ ] `CLOUDFLARE_API_KEY` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
All features + E2E done. Final polish pass.

## Objective
Performance tuning, virtualization, offline QA, final review.

## Research Phase
1. Search: "lighthouse pwa optimization"
2. Search: "solid.js virtualized list performance"
3. Run Lighthouse audit
4. Profile trace rendering
5. Plan: Priority fixes

## Tasks
- [ ] Audit Lighthouse scores
- [ ] Implement trace virtualization if needed
- [ ] Optimize bundle size
- [ ] Test offline scenarios thoroughly
- [ ] Verify cache eviction UX (LRU/size) and stale labels
- [ ] Fix any visual polish issues
- [ ] Review all prompts for retrospective
- [ ] Update docs with final state

## Files to Modify
- Various components for perf
- Service worker cache tuning
- Bundle config optimization

## Test Cases
- [ ] Lighthouse PWA score > 90
- [ ] Large trace renders smoothly
- [ ] Offline works end-to-end
- [ ] All E2E tests still pass
- [ ] "Latest" indicator accurate on long-running sessions

## Verification
- [ ] Production deployment works
- [ ] Performance acceptable
- [ ] No regressions
- [ ] Docs accurate

## Dependencies
- Requires: 18-e2e-tests
- Blocks: None (final phase)
