// EMBERVALE — The Lantern Road: hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (game/index.html plus its ES
// modules, drawn and sounded entirely in code, no network request). This
// program copies game/ and screenshots/ from beside this file into /output
// and writes /output/dossier.json with buildDossier from the vendored
// make.fun library, which is what the judge reads. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, so a local run refuses exactly what the grader refuses:
// at most 4 screenshots of 256 KiB, at most 993 entries and 48 MiB under
// game/, no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): boolean {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    return true;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // The grader keeps a run's output from us, so this local message is where
    // a refusal is read before submitting.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
    return false;
  }
}

// A one-line inventory of what was handed in, printed on every run so a
// local check shows the entry's shape without opening the dossier: how
// many game files went over, their total size, and the screenshots by
// name (the first by name is the cover the judge sees large).
function entrySummary(): string {
  let files = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else { files += 1; bytes += statSync(path).size; }
    }
  };
  walk(join(out, 'game'));
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort()
    : [];
  const kib = Math.round(bytes / 1024);
  return `EMBERVALE handed in: ${files} game files (${kib} KiB), `
    + `${shots.length} screenshots [${shots.join(', ')}], dossier.json written`;
}

// Width and height from a JPEG's start-of-frame segment, or null when
// the file is not a JPEG this scan can read (the dossier builder has
// the final word either way).
function jpegDimensions(path: string): [number, number] | null {
  const buf = readFileSync(path);
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    }
    i += 2 + length;
  }
  return null;
}

// Pre-flight checks with plain messages, so a broken entry fails here
// with the reason named instead of as a dossier refusal: the game must
// have its index.html, and the screenshots must number 3 or 4, each
// within the 256 KiB cap, before anything is copied.
function validateEntry(): boolean {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort()
    : [];
  if (shots.length < 3 || shots.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${shots.length} images, the entry needs 3 or ${caps.screenshots.max}`);
  }
  for (const shot of shots) {
    const size = statSync(join(shotsDir, shot)).size;
    if (size > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${shot} is ${size} bytes, over the ${caps.screenshots.max_bytes} byte cap`);
    }
    const dims = jpegDimensions(join(shotsDir, shot));
    if (dims && (Math.max(...dims) > 1280 || Math.min(...dims) < 480)) {
      problems.push(`screenshots/${shot} is ${dims[0]}x${dims[1]}, outside 480..1280 on a side`);
    }
  }
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  if (problems.length) process.exitCode = 1;
  return problems.length === 0;
}

if (validateEntry()) {
  copyEntry();
  if (writeDossier()) console.log(entrySummary());
}
