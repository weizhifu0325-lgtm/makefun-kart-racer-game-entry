// Lantern Bay Kart Grand Prix — make.fun hand-in entrypoint (Node 22,
// standard library only). The game itself is the static site in game/
// (index.html plus ES modules, no library, no network request). This
// program copies game/ and screenshots/ beside it into /output and
// writes /output/dossier.json with the vendored make.fun library, so
// the judge reads exactly the files that were raced and screenshotted.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ within
// 993 entries and 48 MiB, dossier text capped so the outline the
// judge reads stays the size the kit promises.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // A missing game/ would hand in an empty harbour; fail loudly and
  // early instead of letting the dossier describe nothing at all.
  if (!existsSync(join(here, 'game', 'index.html'))) {
    console.error('main.ts: game/index.html is missing — nothing to hand in');
    process.exitCode = 1;
    return;
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('🏮 Lantern Bay Kart Grand Prix: dossier.json written to', out);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error('main.ts: no dossier.json written:', err.message);
    process.exitCode = 1;
  }
}

handIn();
