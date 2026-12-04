// word-sprout: the hand-in program for the make.fun word-game bounty.
//
// Running this file gathers the finished game and its screenshots into one
// output directory and writes the dossier the scorer reads. It does not
// play the game, change it, or reach the network: it only copies files and
// asks vendor/makefun-game.ts to describe them.
//
//   node main.ts
//
// The output directory is /output inside the grader. Anywhere else, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for it, so a local run
// can point the hand-in at a scratch folder instead.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

/** The repository root: the folder this file lives in. */
const repoRoot = dirname(fileURLToPath(import.meta.url));

/** Where the hand-in goes: /output in the grader, MAKEFUN_OUTPUT_DIR elsewhere. */
const handInDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** The caps the bounty hands buildDossier (see vendor/makefun-game.ts). */
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

/**
 * Replace one folder in the hand-in with a fresh copy from the repository, so
 * a stale file from an earlier run can never survive into the dossier.
 */
function refreshFolder(name: string): void {
  const from = join(repoRoot, name);
  const to = join(handInDir, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(handInDir, { recursive: true });
refreshFolder('game');
refreshFolder('screenshots');

const dossier = buildDossier(handInDir, dossierCaps);
const dossierPath = join(handInDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
console.log(`wrote ${dossierPath} (${dossier.length} bytes)`);
