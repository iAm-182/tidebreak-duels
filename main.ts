// Tidebreak Duels hand-in program (Node 22+, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with buildDossier from the vendored make.fun library, so the judge receives
// the screenshots and a source outline of the game exactly as shipped.
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shotsSource = join(repoRoot, "screenshots");
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, "screenshots"), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
  } catch (error) {
    if (error instanceof DossierError) {
      console.error("main.ts: dossier refused: " + error.message);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

copyEntryTree();
writeDossier();
