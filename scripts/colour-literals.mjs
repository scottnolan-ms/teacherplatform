// Finds hard-coded colours (hex, rgb(), rgba(), hsl(), hsla()) in source files.
// Used by check-colours.mjs to stop new ones being added while old ones are migrated to tokens.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const SCANNED_EXTENSIONS = ['.css', '.ts', '.tsx', '.js', '.jsx'];
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git']);
const IGNORED_FILE = /\.test\.m?[jt]sx?$/;

// Hex colours are 3, 4, 6 or 8 hex digits. The look-behind skips things like `&#123;` and `a#b`.
const HEX = /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const FUNC = /\b(?:rgba?|hsla?)\(\s*\d/g;

export function countColourLiterals(text) {
  return (text.match(HEX)?.length ?? 0) + (text.match(FUNC)?.length ?? 0);
}

export function listColourLiterals(text) {
  const found = [];
  for (const re of [HEX, FUNC]) {
    for (const m of text.matchAll(re)) {
      const line = text.slice(0, m.index).split('\n').length;
      found.push({ line, value: m[0] });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (IGNORED_DIRS.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (SCANNED_EXTENSIONS.some((ext) => name.endsWith(ext)) && !IGNORED_FILE.test(name)) out.push(path);
  }
  return out;
}

// Returns { 'src/App.css': 417, ... } for files with at least one literal, keys in posix form and sorted.
export function scan(root, dirs = ['src']) {
  const counts = {};
  for (const dir of dirs) {
    for (const file of walk(join(root, dir), [])) {
      const n = countColourLiterals(readFileSync(file, 'utf8'));
      if (n > 0) counts[relative(root, file).split(sep).join('/')] = n;
    }
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

// Compares a scan against the baseline. Files may only stay level or go down.
export function compare(current, baseline) {
  const grew = [];
  const shrank = [];
  for (const [file, n] of Object.entries(current)) {
    const allowed = baseline[file] ?? 0;
    if (n > allowed) grew.push({ file, allowed, now: n });
    else if (n < allowed) shrank.push({ file, allowed, now: n });
  }
  for (const [file, allowed] of Object.entries(baseline)) {
    if (!(file in current)) shrank.push({ file, allowed, now: 0 });
  }
  return { grew, shrank };
}

// The ratchet: a baseline entry can only move down. Files at zero are dropped.
export function tightenBaseline(current, baseline) {
  const next = {};
  for (const [file, allowed] of Object.entries(baseline)) {
    const now = current[file] ?? 0;
    const value = Math.min(now, allowed);
    if (value > 0) next[file] = value;
  }
  return Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
}

export function total(counts) {
  return Object.values(counts).reduce((sum, n) => sum + n, 0);
}
