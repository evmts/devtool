# Review: da10fa2

**Commit:** da10fa249e40887bb560757b29b506f1794cf787
**Message:** 🐛 fix(sim): handle navigation internally when onSimulate prop missing
**Date:** 2026-01-09 03:08:51 UTC

## Feedback

The diff goes far beyond making `onSimulate` optional. In `packages/app/src/components/sim/SimForm.tsx`, you remove contract/ABI/function selection and tx context inputs (value/gas/gasPrice/etc.), replacing them with a single raw input + from override. If that functionality is still needed, this is a regression unrelated to the stated fix; please restore those inputs or move this refactor into a separate, intentional change with corresponding updates/tests.
