// Word Sprout — the hand-in program.
//
// What it does, in order:
//   1. works out where the repository lives (the folder holding this file)
//      and where the grader wants the hand-in (MAKEFUN_OUTPUT_DIR, or
//      /output when that is unset);
//   2. copies game/ and screenshots/ from the repository into that folder;
//   3. asks the dossier library to describe those two folders and writes
//      the result as dossier.json beside them.
//
// Nothing here fetches anything: the game is static files, the dossier is
// built from those files alone, and the only modules used are Node's own
// plus the vendored dossier library. Run it with plain node — no build
// step, no install:
//
//   node main.ts

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

/** Where the hand-in goes when the environment says nothing. */
const FALLBACK_OUTPUT = '/output';

/** The two folders the grader expects, copied whole from the repository. */
const HANDED_IN_FOLDERS = ['game', 'screenshots'];

/** The dossier file, written beside the two folders. */
const DOSSIER_FILE = 'dossier.json';

/**
 * The caps the dossier house's gate holds the entry to: the text budget,
 * the screenshot count and size, and the game tree's size. These are the
 * gate's own numbers, repeated here so the dossier this program writes is
 * the one the gate rebuilds from the same folders.
 */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

/** The repository root: the folder this file sits in. */
function repositoryRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

/** The hand-in folder: the environment's choice, or the fallback. */
function outputFolder(): string {
  const chosen = process.env.MAKEFUN_OUTPUT_DIR;
  if (chosen === undefined || chosen === '') return FALLBACK_OUTPUT;
  return resolve(chosen);
}

/**
 * Replace the folder of this name under `parent` with a fresh copy of the
 * repository's folder of the same name, so nothing stale survives from an
 * earlier run into the dossier.
 */
function refreshFolder(root: string, parent: string, folder: string): void {
  const from = join(root, folder);
  const to = join(parent, folder);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

/** Copy the game and its screenshots, then write the dossier. */
function handIn(): void {
  const root = repositoryRoot();
  const out = outputFolder();
  mkdirSync(out, { recursive: true });
  for (const folder of HANDED_IN_FOLDERS) refreshFolder(root, out, folder);
  const dossier = buildDossier(out, DOSSIER_CAPS);
  writeFileSync(join(out, DOSSIER_FILE), dossier);
  console.log(`wrote ${join(out, DOSSIER_FILE)} (${dossier.length} bytes)`);
}

handIn();
