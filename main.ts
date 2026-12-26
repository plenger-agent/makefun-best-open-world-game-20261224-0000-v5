// Tidewarden hand-in program (Node standard library only).
//
// The game itself is the static site under game/ — plain HTML and ES modules a desktop
// browser runs offline. This program stages the entry for grading: it copies game/ and
// screenshots/ beside this file into the output directory and writes dossier.json there
// with the vendored make.fun library, so the judge's summary matches the shipped files.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open the printed address)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(entryRoot, 'screenshots'))) {
  cpSync(join(entryRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer: dossier text, at most four screenshots of 256 KiB, and the
// game tree's file-count, total-size and path-length limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Tidewarden dossier written to ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
  console.log('Entry staged: game/ + screenshots/ copied, dossier.json matches the shipped files.');
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Tidewarden entry refused: ${error.message}`);
    console.error('Check screenshot sizes (max 256 KiB, long side at most 1280) and game/ file limits.');
    process.exitCode = 1;
  } else {
    throw error;
  }
}
