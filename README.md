# Lentera Pasar Malam

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/weni2601/lentera-pasar-malam-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/weni2601/lentera-pasar-malam-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Game cari-perbedaan (spot the difference) bertema pasar malam Indonesia.
Dua panel gambar prosedural berdampingan — tenda warung, bianglala, lampu
gantung, gerobak, papan harga, pengunjung — tampak sama, tapi sejumlah
detail berbeda: objek hilang atau bertambah, warna berubah, angka harga
berubah, posisi bergeser, lampu padam, bayangan berbeda.

## Cara main

- 6 level bertahap: 5, 6, 8, 9, 11, lalu 12 perbedaan.
- Klik / ketuk perbedaan di panel mana pun; penanda lingkaran muncul di
  kedua panel. Klik salah: −3 detik, skor turun, kombo putus.
- Petunjuk terbatas (3 per level) dengan cooldown; timer memberi bonus
  kecepatan; kombo temuan beruntun melipatgandakan skor.
- Keyboard: tombol panah menggerakkan kursor bidik (tampak di kedua
  panel), Enter untuk menandai, H petunjuk, P jeda, M bisu.
- Suara WebAudio hasil sintesis (klik, ketemu, salah, menang), bisa dibisu.
- Deterministik per seed: `?seed=123`, autopilot uji `?demo=123`.

## Menjalankan

Game statis offline, tanpa langkah build dan tanpa jaringan. Sajikan
folder `game/` dengan server statis apa pun lalu buka `index.html`, atau
buka berkasnya langsung di Chrome desktop.

Penyerahan entry: `node main.ts` menyalin `game/` dan `screenshots/` ke
`/output` (atau `MAKEFUN_OUTPUT_DIR`) dan menulis `dossier.json` memakai
`vendor/makefun-game.ts` dari kit make.fun.

## Struktur

- `game/index.html` — halaman + kanvas
- `game/src/rng.js` — RNG deterministik per seed
- `game/src/levels.js` — definisi 6 level dan palet tema
- `game/src/scene.js` — membangun model adegan dan menanam perbedaan
- `game/src/paint.js` — pelukis prosedural tiap elemen pasar malam
- `game/src/audio.js` — bunyi sintesis WebAudio
- `game/src/main.js` — keadaan permainan, masukan, HUD, layar, autopilot
- `screenshots/` — 4 tangkapan layar render asli permainan
- `main.ts` — program penyerahan (Node 22, pustaka standar)

Lisensi MIT, lihat `LICENSE`.
