#!/usr/bin/env node
// Fails if any file has more hard-coded colours than scripts/colour-baseline.json allows.
//
//   npm run check:colours            check (CI, Codex, before committing)
//   npm run check:colours -- --update   lower the baseline after removing literals (it never raises it)
//   npm run check:colours -- --list src/pages/TaskReport.tsx   show each literal in one file with line numbers
//   npm run check:colours -- --init  write the first baseline (only when none exists)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compare, listColourLiterals, scan, tightenBaseline, total } from './colour-literals.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const baselinePath = join(root, 'scripts', 'colour-baseline.json');
const args = process.argv.slice(2);

const save = (counts) => writeFileSync(baselinePath, JSON.stringify(counts, null, 2) + '\n');

if (args[0] === '--list') {
  for (const file of args.slice(1)) {
    const hits = listColourLiterals(readFileSync(join(root, file), 'utf8'));
    console.log(`${file}: ${hits.length}`);
    for (const { line, value } of hits) console.log(`  ${line}: ${value}`);
  }
  process.exit(0);
}

const current = scan(root);

if (args[0] === '--init') {
  if (existsSync(baselinePath)) {
    console.error('colour-baseline.json already exists. Use --update to lower it.');
    process.exit(1);
  }
  save(current);
  console.log(`Baseline written: ${total(current)} colour literals in ${Object.keys(current).length} files.`);
  process.exit(0);
}

if (!existsSync(baselinePath)) {
  console.error('No scripts/colour-baseline.json. Run with --init once.');
  process.exit(1);
}

const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
const { grew, shrank } = compare(current, baseline);

if (args[0] === '--update') {
  const next = tightenBaseline(current, baseline);
  save(next);
  console.log(`Baseline lowered from ${total(baseline)} to ${total(next)} colour literals.`);
  if (grew.length) console.log(`${grew.length} file(s) still over the baseline; --update never raises it.`);
  process.exit(grew.length ? 1 : 0);
}

if (grew.length) {
  console.error('New hard-coded colours. Use a design token instead, e.g. var(--ms-sys-primary).');
  console.error('See AGENTS.md. Token names are listed in ../mathspace-design-system/docs/TOKENS.md.\n');
  for (const { file, allowed, now } of grew) console.error(`  ${file}: ${now} (allowed ${allowed})`);
  console.error('\nShow them with: npm run check:colours -- --list <file>');
  process.exit(1);
}

const saved = shrank.reduce((sum, s) => sum + s.allowed - s.now, 0);
console.log(`OK: ${total(current)} colour literals, baseline ${total(baseline)}.`);
if (saved) console.log(`${saved} fewer than the baseline. Run "npm run check:colours -- --update" to lock that in.`);
