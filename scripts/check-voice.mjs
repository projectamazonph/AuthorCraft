#!/usr/bin/env node
/**
 * Voice guard for AuthorCraft.
 *
 * Scans source text and documentation for banned phrases (shared with the
 * ESLint no-ai-slop plugin) and for em dash characters. Exits with code 1
 * when any violation is found so CI can block the change.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.cwd();
const EM_DASH = /\u2014/;
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.css', '.html'];
const DOC_FILES = [
  'README.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'AGENTS.md',
  'CLAUDE.md',
  'BOOTSTRAP.md',
  'OPERATING_GUIDELINES.md',
  'DESIGN_SYSTEM.md',
  'DOCSTRING_STANDARD.md',
];
const SKIP_DIRECTORIES = new Set([
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  'target',
  'gen',
  'tokens.css',
]);
const ALLOWED_FILES = new Set(['VOICE_GUIDE.md']);

/**
 * Load the shared banned phrase list.
 *
 * @returns {Array<{ phrase: string, alternative: string }>} Banned phrase entries.
 */
function loadBannedPhrases() {
  const file = join(root, 'tools', 'eslint-plugin-no-ai-slop', 'banned-phrases.json');
  return JSON.parse(readFileSync(file, 'utf8'));
}

/**
 * Recursively collect files that match one of the allowed extensions.
 *
 * @param {string} directory Directory to walk.
 * @param {string[]} extensions Lowercase file extensions to include.
 * @param {string[]} collected Accumulator for absolute paths.
 * @returns {string[]} Matching absolute file paths.
 */
function collect(directory, extensions, collected = []) {
  for (const entry of readdirSync(directory)) {
    if (SKIP_DIRECTORIES.has(entry)) continue;
    const full = join(directory, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      collect(full, extensions, collected);
    } else if (extensions.includes(entry.slice(entry.lastIndexOf('.')))) {
      collected.push(full);
    }
  }
  return collected;
}

/**
 * Scan one file for em dashes and banned phrases.
 *
 * @param {string} file Absolute path to scan.
 * @param {Array<{ phrase: string }>} phrases Banned phrase entries.
 * @returns {string[]} Human-readable violations.
 */
function scanFile(file, phrases) {
  const display = relative(root, file).split(sep).join('/');
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const violations = [];
  lines.forEach((line, index) => {
    if (EM_DASH.test(line)) {
      violations.push(`${display}:${index + 1} em dash is not allowed`);
    }
    const lower = line.toLowerCase();
    for (const { phrase } of phrases) {
      if (lower.includes(phrase.toLowerCase())) {
        violations.push(`${display}:${index + 1} banned phrase "${phrase}"`);
      }
    }
  });
  return violations;
}

const phrases = loadBannedPhrases();
const sourceFiles = collect(join(root, 'src'), SOURCE_EXTENSIONS);
const docsDir = collect(join(root, 'docs'), ['.md']);
const rootDocs = DOC_FILES.map((name) => join(root, name));
const files = [...sourceFiles, ...docsDir, ...rootDocs].filter(
  (file) => existsSync(file) && !ALLOWED_FILES.has(file.slice(file.lastIndexOf(sep) + 1)),
);

const violations = files.flatMap((file) => scanFile(file, phrases));

if (violations.length > 0) {
  console.error(`Voice check failed with ${violations.length} violation(s):`);
  for (const violation of violations) console.error(`  ${violation}`);
  process.exit(1);
}

console.log(`Voice check passed across ${files.length} file(s).`);
