#!/usr/bin/env bun
/**
 * Memory management script for ralph
 * Usage: bun scripts/memory.ts "memory text to add"
 *
 * Appends memory to prompts/memory.md with timestamp
 * Evicts oldest when >20 memories
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MEMORY_FILE = join(import.meta.dir, '../prompts/memory.md');
const MAX_MEMORIES = 20;

function getTimestamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function parseMemories(content: string): string[] {
  const lines = content.split("\n");
  const memories: string[] = [];

  for (const line of lines) {
    // Memory lines start with "- ["
    if (line.trim().startsWith("- [")) {
      memories.push(line);
    }
  }

  return memories;
}

function formatMemoryFile(memories: string[]): string {
  const header = `# Ralph Memories

Short-term memories for ralph sessions. Max ${MAX_MEMORIES} entries, oldest evicted first.
Format: \`- [YYYY-MM-DD HH:mm] <memory>\`

---

`;
  return `${header + memories.join('\n')}\n`;
}

function addMemory(text: string): void {
  // Read existing file
  let content = "";
  if (existsSync(MEMORY_FILE)) {
    content = readFileSync(MEMORY_FILE, "utf-8");
  }

  // Parse existing memories
  const memories = parseMemories(content);

  // Add new memory
  const timestamp = getTimestamp();
  const newMemory = `- [${timestamp}] ${text}`;
  memories.push(newMemory);

  // Evict oldest if over limit
  while (memories.length > MAX_MEMORIES) {
    const evicted = memories.shift();
    console.log(`Evicted: ${evicted}`);
  }

  // Write back
  const newContent = formatMemoryFile(memories);
  writeFileSync(MEMORY_FILE, newContent);

  console.log(`Added memory: ${newMemory}`);
  console.log(`Total memories: ${memories.length}/${MAX_MEMORIES}`);
}

// Main
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log("Usage: bun scripts/memory.ts \"memory text\"");
  console.log("\nCurrent memories:");
  if (existsSync(MEMORY_FILE)) {
    const content = readFileSync(MEMORY_FILE, 'utf-8');
    const memories = parseMemories(content);
    for (const m of memories) {
      console.log(m);
    }
    console.log(`\nTotal: ${memories.length}/${MAX_MEMORIES}`);
  } else {
    console.log('(no memories yet)');
  }
  process.exit(0);
}

const memoryText = args.join(" ");
addMemory(memoryText);
