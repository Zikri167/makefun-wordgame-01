// Spellchain v4 hand-in: copy the static game and screenshots to the
// output directory, then write the make.fun dossier for them.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyIntoOutput(name: string): void {
  // Clear any stale copy first so repeated runs stay byte-identical.
  rmSync(join(outputDir, name), { recursive: true, force: true });
  cpSync(join(repoDir, name), join(outputDir, name), { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyIntoOutput("game");
  copyIntoOutput("screenshots");

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outputDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Spellchain hand-in rejected: ${error.message}`);
      process.exit(1);
    }
    throw error;
  }

  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    `Spellchain dossier written to ${join(outputDir, "dossier.json")} (${dossier.length} bytes)`,
  );
}

main();
