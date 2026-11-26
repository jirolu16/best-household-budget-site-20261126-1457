// Pocket Table's handover script: `node main.ts` packages this entry
// for the judge. The static site in app/ (plain files, no build step of
// their own) and the pictures in screenshots/ are copied into the output
// directory, and a dossier.json describing the bundle is generated there
// with the vendored make.fun library. The output directory comes from
// the MAKEFUN_OUTPUT_DIR variable when it is set, and else is /output.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier as assembleDossier } from './vendor/makefun-frontend.ts';

// The folder this script lives in; app/ and screenshots/ sit beside it.
const entryDir: string = dirname(fileURLToPath(import.meta.url));
// Where the finished bundle is delivered.
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Create a directory, along with any parents it is missing.
function ensureDir(path: string): void {
  mkdirSync(path, { recursive: true });
}

// Copy a folder and everything inside it, one entry at a time.
function copyTree(from: string, to: string): void {
  ensureDir(to);
  for (const name of readdirSync(from)) {
    const source = join(from, name);
    const target = join(to, name);
    if (statSync(source).isDirectory()) copyTree(source, target);
    else copyFileSync(source, target);
  }
}

// The limits the dossier is built under: how much text it may quote,
// how many screenshots it may carry and how large each one may be, and
// how big the app folder may grow before an entry is refused.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

// Hand the entry in: app first, then the screenshots when the entry has
// any (their folder is created either way), and the dossier last.
function main(): void {
  ensureDir(outputDir);
  copyTree(join(entryDir, 'app'), join(outputDir, 'app'));
  const shotsTarget = join(outputDir, 'screenshots');
  ensureDir(shotsTarget);
  const shotsSource = join(entryDir, 'screenshots');
  if (existsSync(shotsSource)) copyTree(shotsSource, shotsTarget);
  const dossier = assembleDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Pocket Table handed in: app/ and screenshots/ copied to ${outputDir}, dossier.json written (${dossier.length} bytes).`);
}
main();
