#!/bin/bash
# Codex review script - runs codex on a commit and saves feedback
# Called from .husky/post-commit with commit hash as argument
# Creates .critical.md if security issues found, regular .md otherwise

set -e

REPO_ROOT=$(git rev-parse --show-toplevel)
REVIEWS_DIR="$REPO_ROOT/reviews"
COMMIT_SHORT="${1:-$(git rev-parse --short HEAD)}"
COMMIT_HASH=$(git rev-parse "$COMMIT_SHORT")
COMMIT_MSG=$(git log -1 --pretty=%B "$COMMIT_SHORT")
COMMIT_DIFF=$(git show "$COMMIT_SHORT")

mkdir -p "$REVIEWS_DIR"

echo "Reviewing commit $COMMIT_SHORT with Codex..."

# Get review from Codex - ask specifically about security issues
REVIEW=$(printf 'Review this git commit. Focus on:
1. Security issues (injection, XSS, secrets, auth bypass, etc.)
2. Bugs and logic errors
3. Performance problems
4. Code quality concerns

If the code looks good with no significant issues, respond with exactly '\''LGTM'\''.
If there are SECURITY issues, start your response with '\''SECURITY:'\''.
Otherwise, provide specific actionable feedback.

Commit: %s
Message: %s

Diff:
%s' "$COMMIT_SHORT" "$COMMIT_MSG" "$COMMIT_DIFF" | codex exec --full-auto)

# Check if review is LGTM
if echo "$REVIEW" | grep -qi "^LGTM$"; then
  echo "Review: LGTM - no issues found"
  exit 0
fi

if echo "$REVIEW" | grep -qi "looks good\|no issues\|no problems\|nothing to"; then
  echo "Review: No actionable feedback"
  exit 0
fi

# Determine if critical (security issue)
if echo "$REVIEW" | grep -qi "^SECURITY:"; then
  REVIEW_FILE="$REVIEWS_DIR/$COMMIT_SHORT.critical.md"
  echo "CRITICAL: Security issue detected!"
else
  REVIEW_FILE="$REVIEWS_DIR/$COMMIT_SHORT.md"
fi

# Save review to file
cat > "$REVIEW_FILE" << EOF
# Review: $COMMIT_SHORT

**Commit:** $COMMIT_HASH
**Message:** $(echo "$COMMIT_MSG" | head -1)
**Date:** $(date -u +"%Y-%m-%d %H:%M:%S UTC")

## Feedback

$REVIEW
EOF

echo "Review saved to $REVIEW_FILE"
