// LENTERA PASAR MALAM — penyerahan entry make.fun (Node 22, pustaka standar saja).
//
// Program ini menyalin folder game/ dan screenshots/ di samping berkas ini ke
// direktori keluaran (/output di dalam grader, atau MAKEFUN_OUTPUT_DIR di luar
// grader), lalu menulis dossier.json dengan buildDossier dari vendor kit.
// Game-nya sendiri statis dan offline: game/index.html + modul ES di game/src/,
// tanpa langkah build dan tanpa permintaan jaringan.
//
// Jalankan lokal:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang sama dengan yang dipakai scorer: teks dossier 160 KiB, maksimal
// 4 screenshot masing-masing 256 KiB, game/ maksimal 993 entri dan 48 MiB,
// satu path di game/ maksimal 1000 byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // Ringkasan satu baris supaya log lokal langsung menunjukkan apa yang
  // diserahkan: ukuran dossier dan jumlah berkas game + screenshot.
  const countFiles = (dir: string): number =>
    readdirSync(dir, { withFileTypes: true })
      .reduce((n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1), 0);
  console.log(
    `dossier.json tertulis (${Buffer.byteLength(dossier)} byte) di ${out}; ` +
    `${countFiles(join(out, 'game'))} berkas game, ` +
    `${countFiles(join(out, 'screenshots'))} screenshot`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // Grader tidak menunjukkan keluaran program ini, jadi jalankan lokal untuk
  // membaca alasan penolakan dossier sebelum submit.
  console.error(`main.ts: dossier.json tidak ditulis: ${err.message}`);
  process.exitCode = 1;
}
