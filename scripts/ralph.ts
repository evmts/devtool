#!/usr/bin/env bun
/**
 * Ralph - Automated development loop
 *
 * Usage:
 *   bun scripts/ralph.ts [--timeout <minutes>] [--remember]
 *
 * Runs claude code sessions in a loop:
 * 1. Check for .critical.md reviews -> fix one
 * 2. Check for regular reviews -> fix one
 * 3. Otherwise -> find smallest piece of work
 *
 * Sleeps 5 minutes between iterations.
 * Logs to stdout AND logs/ralph-<timestamp>.log
 */

import { $ } from 'bun';
import { appendFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PROJECT_ROOT = join(import.meta.dir, '..');
const LOGS_DIR = join(PROJECT_ROOT, 'logs');
const REVIEWS_DIR = join(PROJECT_ROOT, 'reviews');

// Parse arguments
const args = process.argv.slice(2);
let timeoutMinutes: number | null = null;
let remember = false;

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--timeout' && args[i + 1]) {
    timeoutMinutes = parseInt(args[i + 1], 10);
    i += 1;
  } else if (args[i] === '--remember') {
    remember = true;
  }
}

// Setup logging
mkdirSync(LOGS_DIR, { recursive: true });
const logFile = join(LOGS_DIR, `ralph-${Date.now()}.log`);

function log(message: string): void {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${message}`;
  console.log(line);
  appendFileSync(logFile, `${line}\n`);
}

// Graceful shutdown
let shouldStop = false;
const controller = new AbortController();

process.on('SIGINT', () => {
  log('SIGINT received, finishing current cycle...');
  shouldStop = true;
  controller.abort();
});

process.on('SIGTERM', () => {
  log('SIGTERM received, finishing current cycle...');
  shouldStop = true;
  controller.abort();
});

// Find review files
function findReviews(): { critical: string[]; regular: string[] } {
  if (!existsSync(REVIEWS_DIR)) {
    return { critical: [], regular: [] };
  }

  const files = readdirSync(REVIEWS_DIR).filter((f) => f.endsWith('.md'));
  const critical = files.filter((f) => f.endsWith('.critical.md'));
  const regular = files.filter((f) => !f.endsWith('.critical.md'));

  return { critical, regular };
}

// Get current git HEAD
async function getHead(): Promise<string> {
  const result = await $`git rev-parse HEAD`.cwd(PROJECT_ROOT).text();
  return result.trim();
}

// Summarize noisy output (compress debug logs, long traces)
function summarizeOutput(output: string): string {
  const lines = output.split('\n');
  const summarized: string[] = [];
  let debugCount = 0;
  let inDebugBlock = false;

  for (const line of lines) {
    // Detect debug/verbose output patterns
    const isDebug =
      line.includes('[DEBUG]') ||
      line.includes('TRACE') ||
      line.match(/^\s+at\s+/) || // stack traces
      line.match(/^(Reading|Writing|Checking)\s+\d+/) || // file operations
      line.length > 500; // very long lines

    if (isDebug) {
      if (!inDebugBlock) {
        inDebugBlock = true;
        debugCount = 1;
      } else {
        debugCount += 1;
      }
    } else {
      if (inDebugBlock) {
        summarized.push(`[... ${debugCount} debug lines omitted ...]`);
        inDebugBlock = false;
        debugCount = 0;
      }
      summarized.push(line);
    }
  }

  if (inDebugBlock) {
    summarized.push(`[... ${debugCount} debug lines omitted ...]`);
  }

  // Truncate if still too long (git notes have limits)
  const result = summarized.join('\n');
  if (result.length > 50000) {
    return `${result.slice(0, 50000)}\n[... truncated ...]`;
  }

  return result;
}

// Add git notes to commits made during session
async function addGitNotes(
  headBefore: string,
  headAfter: string,
  output: string,
  mode: string,
): Promise<void> {
  if (headBefore === headAfter) {
    log('No new commits, skipping git notes');
    return;
  }

  const summarized = summarizeOutput(output);
  const note = `ralph session (${mode})\n\n${summarized}`;

  // Add note to the new HEAD commit
  try {
    await $`git notes add -f -m ${note} ${headAfter}`.cwd(PROJECT_ROOT);
    log(`Added git notes to ${headAfter.slice(0, 7)}`);
  } catch (e) {
    log(`Failed to add git notes: ${e}`);
  }
}

// Run claude with given prompt
async function runClaude(prompt: string): Promise<string> {
  log(`Running: claude -p "${prompt}"`);

  try {
    const result = await $`claude --print -p ${prompt}`.cwd(PROJECT_ROOT).text();
    return result;
  } catch (e) {
    log(`Claude session failed: ${e}`);
    return `ERROR: ${e}`;
  }
}

// Sleep with abort support
async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timeout = setTimeout(resolve, ms);
    controller.signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timeout);
        resolve();
      },
      { once: true },
    );
  });
}

// Main loop
async function main(): Promise<void> {
  const startTime = Date.now();
  let iteration = 0;

  log('='.repeat(60));
  log('Ralph starting');
  log(`Log file: ${logFile}`);
  log(
    `Timeout: ${timeoutMinutes ? `${timeoutMinutes} minutes` : 'none'}`,
  );
  log(`Remember: ${remember}`);
  log('='.repeat(60));

  while (!shouldStop) {
    // Check timeout
    if (timeoutMinutes) {
      const elapsed = (Date.now() - startTime) / 1000 / 60;
      if (elapsed >= timeoutMinutes) {
        log(`Timeout reached (${timeoutMinutes} minutes)`);
        break;
      }
    }

    iteration += 1;
    log('');
    log(`=== Iteration ${iteration} ===`);

    // Get HEAD before session
    const headBefore = await getHead();
    log(`HEAD before: ${headBefore.slice(0, 7)}`);

    // Check for reviews (hardcoded priority)
    const { critical, regular } = findReviews();
    let mode: string;
    let prompt: string;

    if (critical.length > 0) {
      // Fix critical review
      const reviewFile = join(REVIEWS_DIR, critical[0]);
      mode = 'fix-critical';
      prompt = `/ralph --fix-review ${reviewFile}`;
      log(
        `Found ${critical.length} critical review(s), fixing: ${critical[0]}`,
      );
    } else if (regular.length > 0) {
      // Fix regular review
      const reviewFile = join(REVIEWS_DIR, regular[0]);
      mode = 'fix-review';
      prompt = `/ralph --fix-review ${reviewFile}`;
      log(`Found ${regular.length} review(s), fixing: ${regular[0]}`);
    } else {
      // Normal mode - find work
      mode = 'work';
      prompt = remember ? '/ralph --remember' : '/ralph';
      log('No reviews, finding next piece of work');
    }

    // Run claude session
    const output = await runClaude(prompt);

    // Get HEAD after session
    const headAfter = await getHead();
    log(`HEAD after: ${headAfter.slice(0, 7)}`);

    // Add git notes if commits were made
    await addGitNotes(headBefore, headAfter, output, mode);

    // Check if we should stop
    if (shouldStop) {
      log('Stopping due to signal');
      break;
    }

    // Report
    log('');
    log('--- Iteration Summary ---');
    log(`Mode: ${mode}`);
    log(`Commits made: ${headBefore !== headAfter ? 'yes' : 'no'}`);
    log(`Output length: ${output.length} chars`);

    // Sleep before next iteration
    log('');
    log('Sleeping 5 minutes...');
    await sleep(5 * 60 * 1000);
  }

  log('');
  log('='.repeat(60));
  log(`Ralph finished after ${iteration} iterations`);
  log('='.repeat(60));
}

main().catch((e) => {
  log(`Fatal error: ${e}`);
  process.exit(1);
});
