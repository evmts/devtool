#!/bin/bash
# Git notes helper script for prompt-driven development

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

usage() {
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  add-prompt <commit> <message>   Add prompt note to commit"
    echo "  add-review <commit> <message>   Add codex review note to commit"
    echo "  show <commit>                   Show notes for commit"
    echo "  list                            List recent commits with notes"
    echo "  find-prompt <index>             Find prompt file by index"
    echo "  current                         Show current prompt (first incomplete)"
    echo ""
    echo "Examples:"
    echo "  $0 add-prompt HEAD 'Add block detail page'"
    echo "  $0 add-review HEAD 'Fixed precision loss issue'"
    echo "  $0 show abc1234"
    echo "  $0 current"
}

add_prompt_note() {
    local commit="$1"
    local message="$2"

    if [ -z "$commit" ] || [ -z "$message" ]; then
        echo -e "${RED}Error: commit and message required${NC}"
        usage
        exit 1
    fi

    git notes add -f -m "prompt: $message" "$commit"
    echo -e "${GREEN}Added prompt note to $commit${NC}"
}

add_review_note() {
    local commit="$1"
    local message="$2"

    if [ -z "$commit" ] || [ -z "$message" ]; then
        echo -e "${RED}Error: commit and message required${NC}"
        usage
        exit 1
    fi

    git notes add -f -m "codex-review: $message" "$commit"
    echo -e "${GREEN}Added codex review note to $commit${NC}"
}

show_notes() {
    local commit="$1"

    if [ -z "$commit" ]; then
        commit="HEAD"
    fi

    echo -e "${YELLOW}Notes for $commit:${NC}"
    git notes show "$commit" 2>/dev/null || echo "(no notes)"
}

list_recent() {
    echo -e "${YELLOW}Recent commits with notes:${NC}"
    git log --oneline -20 --notes --format="%h %s %N" | grep -v "^$" | head -20
}

find_prompt() {
    local index="$1"

    if [ -z "$index" ]; then
        echo -e "${RED}Error: index required${NC}"
        exit 1
    fi

    local padded=$(printf "%02d" "$index")
    local file=$(ls "$PROJECT_ROOT/prompts/$padded-"*.md 2>/dev/null | head -1)

    if [ -z "$file" ]; then
        echo -e "${RED}No prompt found for index $index${NC}"
        exit 1
    fi

    echo "$file"
}

find_current_prompt() {
    # Find first prompt with incomplete status (unchecked boxes)
    for file in "$PROJECT_ROOT/prompts/"*.md; do
        if [ -f "$file" ]; then
            # Check if file has unchecked boxes in Status section
            if grep -A 10 "^## Status" "$file" | grep -q "\- \[ \]"; then
                echo -e "${YELLOW}Current prompt:${NC} $(basename "$file")"
                echo ""
                grep -A 10 "^## Status" "$file"
                return
            fi
        fi
    done

    echo -e "${GREEN}All prompts complete!${NC}"
}

# Main command dispatch
case "${1:-}" in
    add-prompt)
        add_prompt_note "$2" "$3"
        ;;
    add-review)
        add_review_note "$2" "$3"
        ;;
    show)
        show_notes "$2"
        ;;
    list)
        list_recent
        ;;
    find-prompt)
        find_prompt "$2"
        ;;
    current)
        find_current_prompt
        ;;
    -h|--help|help)
        usage
        ;;
    *)
        usage
        exit 1
        ;;
esac
