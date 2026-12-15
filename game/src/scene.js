// scene.js — membangun model adegan pasar malam untuk satu level dan
// menanam perbedaan di panel kanan.
//
// Adegan adalah daftar item (tenda, lampu gantung, pengunjung, gerobak,
// dst). Tiap item boleh membawa `muts`: mutasi per bagian yang HANYA
// diterapkan saat melukis panel kanan. Kandidat perbedaan dikumpulkan
// bersama itemnya; pemilih mengambil sejumlah yang direncanakan level
// dengan jarak antar-pusat minimum supaya adil, dan mengutamakan
// keragaman jenis. Jumlah terpasang diverifikasi sama dengan rencana —
// kalau tidak, buildScene melempar error, bukan diam-diam kurang.

import { levelRng } from './rng.js';
import { LEVELS, PANEL_W, PANEL_H, BRIGHT, SKIN, SHIRTS, FOODS, GOODS } from './levels.js';

const LABEL = {
  hilang: 'Objek hilang',
  tambah: 'Objek bertambah',
  warna: 'Warna berubah',
  angka: 'Angka harga berubah',
  teks: 'Tulisan papan berubah',
  geser: 'Posisi bergeser',
  lampu: 'Lampu padam/nyala',
  bayangan: 'Bayangan berubah',
};

function otherColor(rng, current) {
  let c = rng.pick(BRIGHT);
  let guard = 0;
  while (c === current && guard++ < 12) c = rng.pick(BRIGHT);
  return c;
}

// Kandidat: { item, part, type, cx, cy, r, data }
function cand(list, item, part, type, cx, cy, r, data) {
  list.push({ item, part, type, cx, cy, r, data });
}

export function buildScene(seed, levelIndex) {
  const level = LEVELS[levelIndex];
  const rng = levelRng(seed, levelIndex);
  const items = [];
  const candidates = [];
  const add = (item) => { item.muts = {}; items.push(item); return item; };

  // ---- Latar: langit, bintang, bulan, atap rumah, jendela menyala ----
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng.range(4, PANEL_W - 4), y: rng.range(4, 200), r: rng.range(0.7, 2.1), tw: rng.range(0, 6.28) });
  }
  const roofs = [];
  let rx = -10;
  while (rx < PANEL_W + 10) {
    const w = rng.range(70, 130);
    roofs.push({ x: rx, w, h: rng.range(46, 92) });
    rx += w + rng.range(2, 10);
  }
  const windows = [];
  for (const roof of roofs) {
    const cols = Math.max(1, Math.floor(roof.w / 30));
    for (let c = 0; c < cols; c++) {
      if (rng.chance(0.55)) {
        windows.push({
          x: roof.x + 12 + c * 28, y: 252 - roof.h + rng.range(14, 30),
          lit: rng.chance(0.8),
        });
      }
    }
  }
  const backdrop = add({
    kind: 'backdrop', stars, roofs, windows,
    moon: { x: rng.range(60, 130), y: rng.range(42, 66), r: 21 },
  });
  const litWin = windows.find((w) => w.lit && w.x > 30 && w.x < PANEL_W - 30);
  if (litWin) {
    cand(candidates, backdrop, 'window', 'lampu', litWin.x + 5, litWin.y + 7, 24,
      { x: litWin.x, y: litWin.y });
  }
  cand(candidates, backdrop, 'moon', 'warna', backdrop.moon.x, backdrop.moon.y, 30,
    { tint: '#ffd6a5' });

  // ---- Bianglala latar ----
  const ferris = add({
    kind: 'ferris',
    cx: levelIndex % 2 === 0 ? 492 : 114,
    cy: 128, r: 92 * level.ferris,
    gondolas: Array.from({ length: 10 }, (_, i) => ({
      color: BRIGHT[(i * 3 + levelIndex) % BRIGHT.length],
    })),
  });
  const gIdx = rng.int(0, 9);
  const gAng = (gIdx / 10) * Math.PI * 2 + 0.31;
  cand(candidates, ferris, 'gondola', 'warna',
    ferris.cx + Math.cos(gAng) * ferris.r, ferris.cy + Math.sin(gAng) * ferris.r, 26,
    { index: gIdx, color: otherColor(rng, ferris.gondolas[gIdx].color) });

  // ---- Lampu gantung tiga baris (kabel melengkung + bohlam) ----
  const lightRows = [64, 108, 152];
  lightRows.forEach((y, row) => {
    const bulbs = [];
    const n = 11 + row * 2;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = 18 + t * (PANEL_W - 36);
      const yy = y + Math.sin(t * Math.PI) * 26 + 8;
      bulbs.push({ x, y: yy, color: BRIGHT[(i + row * 4 + levelIndex) % BRIGHT.length] });
    }
    const item = add({ kind: 'lights', y, bulbs });
    const bi = rng.int(2, n - 3);
    cand(candidates, item, `bulb${row}`, 'lampu', bulbs[bi].x, bulbs[bi].y + 6, 24,
      { index: bi });
    const bj = rng.int(2, n - 3);
    if (bj !== bi) {
      cand(candidates, item, `bulbColor${row}`, 'warna', bulbs[bj].x, bulbs[bj].y + 6, 24,
        { index: bj, color: otherColor(rng, bulbs[bj].color) });
    }
  });

  // ---- Bendera segitiga (bunting) di bawah lampu ----
  const flags = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    flags.push({
      x: 26 + t * (PANEL_W - 52),
      y: 186 + Math.sin(t * Math.PI) * 20,
      color: BRIGHT[(i * 2 + 1) % BRIGHT.length],
    });
  }
  const bunting = add({ kind: 'bunting', flags });
  const fi = rng.int(2, 11);
  cand(candidates, bunting, 'flag', 'warna', flags[fi].x, flags[fi].y + 9, 24,
    { index: fi, color: otherColor(rng, flags[fi].color) });
  const fj = rng.int(2, 11);
  if (fj !== fi) {
    cand(candidates, bunting, 'flagGone', 'hilang', flags[fj].x, flags[fj].y + 9, 24,
      { index: fj });
  }

  // ---- Tiga tenda warung/kios ----
  const tentCenters = [104, 303, 502];
  const names = rng.shuffled(levelIndex % 2 === 0 ? FOODS : GOODS);
  tentCenters.forEach((cx, ti) => {
    const price = rng.pick([5, 8, 10, 12, 15, 20, 25]);
    const tent = add({
      kind: 'tent', cx, w: 186, roofY: 238, counterY: 392,
      name: names[ti % names.length],
      price,
      colorA: ti === 1 ? level.accent : level.tentA,
      colorB: level.tentB,
      lantern: BRIGHT[(ti * 3 + 2) % BRIGHT.length],
      jars: Array.from({ length: 5 }, (_, i) => BRIGHT[(i + ti * 2) % BRIGHT.length]),
      crates: rng.int(2, 3),
      hanging: Array.from({ length: 4 }, (_, i) => BRIGHT[(i * 3 + ti) % BRIGHT.length]),
    });
    // Papan nama + harga di fasad tenda.
    cand(candidates, tent, 'price', 'angka', cx + 44, 300, 30,
      { price: price + rng.pick([-3, -2, 2, 3, 5]) });
    const altName = names[(ti + 3) % names.length];
    cand(candidates, tent, 'sign', 'teks', cx - 30, 300, 32, { name: altName });
    cand(candidates, tent, 'roof', 'warna', cx - 58, 256, 30,
      { colorA: otherColor(rng, tent.colorA) });
    cand(candidates, tent, 'lantern', 'lampu', cx + 74, 330, 26, {});
    const ji = rng.int(0, 4);
    cand(candidates, tent, 'jar', 'warna', cx - 56 + ji * 28, 372, 24,
      { index: ji, color: otherColor(rng, tent.jars[ji]) });
    cand(candidates, tent, 'crate', 'hilang', cx - 72, 424, 28, {});
    const hi = rng.int(0, 3);
    cand(candidates, tent, 'hanging', 'hilang', cx - 48 + hi * 32, 338, 24,
      { index: hi });
  });

  // ---- Balon, layangan, pohon, tiang lampu ----
  const balloons = add({
    kind: 'balloons', x: rng.range(40, 58), y: 394,
    balls: Array.from({ length: 6 }, (_, i) => ({
      dx: rng.range(-26, 26), dy: rng.range(-58, -8),
      color: BRIGHT[(i * 2 + levelIndex) % BRIGHT.length],
    })),
  });
  const b0 = balloons.balls[1];
  cand(candidates, balloons, 'balloon', 'hilang',
    balloons.x + b0.dx, balloons.y + b0.dy, 26, { index: 1 });
  const b1 = balloons.balls[4];
  cand(candidates, balloons, 'balloonColor', 'warna',
    balloons.x + b1.dx, balloons.y + b1.dy, 26,
    { index: 4, color: otherColor(rng, b1.color) });

  const kite = add({
    kind: 'kite', x: rng.range(430, 520), y: rng.range(70, 96),
    color: rng.pick(BRIGHT), tail: rng.int(4, 6),
  });
  cand(candidates, kite, 'kiteColor', 'warna', kite.x, kite.y, 28,
    { color: otherColor(rng, kite.color) });
  cand(candidates, kite, 'kiteGone', 'hilang', kite.x, kite.y, 28, {});

  const tree = add({ kind: 'tree', x: 566, y: 452, fruit: 7 });
  cand(candidates, tree, 'fruit', 'hilang', 552, 330, 26, { index: 2 });

  [26, 580].forEach((x, li) => {
    const lamp = add({ kind: 'lampPost', x, y: 452, color: '#ffe9a8' });
    cand(candidates, lamp, 'lamp', 'lampu', x, 300, 28, {});
    void li;
  });

  // ---- Gerobak, kucing, genangan, speaker, drum ----
  const cart = add({
    kind: 'cart', x: rng.range(150, 210), y: 470,
    color: rng.pick(BRIGHT), umbrella: rng.pick(BRIGHT),
    pots: rng.int(2, 3),
  });
  cand(candidates, cart, 'umbrella', 'warna', cart.x, cart.y - 78, 32,
    { color: otherColor(rng, cart.umbrella) });
  cand(candidates, cart, 'cartShadow', 'bayangan', cart.x + 34, cart.y + 26, 30, {});
  cand(candidates, cart, 'pot', 'hilang', cart.x - 22, cart.y - 34, 24, {});

  const cat = add({ kind: 'cat', x: rng.range(420, 480), y: 508, color: '#f4a261' });
  cand(candidates, cat, 'catGone', 'hilang', cat.x, cat.y - 8, 26, {});
  cand(candidates, cat, 'catColor', 'warna', cat.x, cat.y - 8, 26,
    { color: '#6c757d' });

  const puddle = add({ kind: 'puddle', x: rng.range(250, 340), y: 516, w: 96 });
  cand(candidates, puddle, 'puddle', 'bayangan', puddle.x, puddle.y, 34, {});

  const speakers = add({ kind: 'speakers', x: 540, y: 452, big: levelIndex >= 4 });
  cand(candidates, speakers, 'speaker', 'warna', 540, 404, 28,
    { color: otherColor(rng, '#e4572e') });

  const drum = add({ kind: 'drum', x: rng.range(330, 380), y: 486, color: rng.pick(BRIGHT) });
  cand(candidates, drum, 'drumShift', 'geser', drum.x, drum.y - 16, 28, { dx: 34 });
  cand(candidates, drum, 'drumColor', 'warna', drum.x, drum.y - 16, 28,
    { color: otherColor(rng, drum.color) });

  // ---- Pengunjung ----
  const people = [];
  for (let i = 0; i < level.crowd; i++) {
    const person = add({
      kind: 'person',
      x: 44 + (i + 0.5) * ((PANEL_W - 88) / level.crowd) + rng.range(-12, 12),
      y: rng.range(478, 506),
      scale: rng.range(0.86, 1.08),
      shirt: SHIRTS[(i * 3 + levelIndex) % SHIRTS.length],
      skin: rng.pick(SKIN),
      hat: rng.chance(0.45) ? rng.pick(BRIGHT) : null,
      bag: rng.chance(0.4) ? rng.pick(BRIGHT) : null,
      flip: rng.chance(0.5),
    });
    people.push(person);
    cand(candidates, person, 'shirt', 'warna', person.x, person.y - 34, 28,
      { color: otherColor(rng, person.shirt) });
    cand(candidates, person, 'personGone', 'hilang', person.x, person.y - 30, 30, {});
    cand(candidates, person, 'personShift', 'geser', person.x, person.y - 30, 30,
      { dx: rng.pick([-36, 36]) });
    cand(candidates, person, 'personShadow', 'bayangan', person.x + 16, person.y + 8, 26, {});
    if (person.hat) {
      cand(candidates, person, 'hat', 'hilang', person.x, person.y - 62, 24, {});
    }
    if (person.bag) {
      cand(candidates, person, 'bag', 'warna', person.x + 16, person.y - 26, 24,
        { color: otherColor(rng, person.bag) });
    }
  }

  // ---- Objek "bertambah": hanya muncul di kanan bila terpilih ----
  const extras = [
    add({ kind: 'cat', x: rng.range(90, 140), y: 514, color: '#adb5bd', addable: true }),
    add({
      kind: 'person', x: rng.range(470, 530), y: 492, scale: 0.98,
      shirt: rng.pick(SHIRTS), skin: rng.pick(SKIN),
      hat: rng.pick(BRIGHT), bag: null, flip: true, addable: true,
    }),
    add({ kind: 'lanternPole', x: rng.range(280, 330), y: 452, color: rng.pick(BRIGHT), addable: true }),
    add({
      kind: 'balloons', x: rng.range(516, 548), y: 388,
      balls: Array.from({ length: 4 }, (_, i) => ({
        dx: rng.range(-20, 20), dy: rng.range(-48, -6), color: BRIGHT[(i * 3 + 1) % BRIGHT.length],
      })),
      addable: true,
    }),
    add({ kind: 'kite', x: rng.range(120, 190), y: rng.range(56, 84), color: rng.pick(BRIGHT), tail: 5, addable: true }),
  ];
  for (const extra of extras) {
    const cy = extra.kind === 'person' ? extra.y - 32
      : extra.kind === 'balloons' ? extra.y - 30
      : extra.kind === 'lanternPole' ? extra.y - 120
      : extra.y - 8;
    cand(candidates, extra, 'added', 'tambah', extra.x, cy, 30, {});
  }

  // ---- Pilih perbedaan: beragam jenis, berjarak cukup, satu per bagian ----
  const planned = level.diffs;
  const byType = new Map();
  for (const c of rng.shuffled(candidates)) {
    if (!byType.has(c.type)) byType.set(c.type, []);
    byType.get(c.type).push(c);
  }
  // Urutan giliran jenis diacak supaya komposisi berubah per seed.
  const typeOrder = rng.shuffled([...byType.keys()]);
  const queue = [];
  let round = 0;
  while (queue.length < candidates.length) {
    let progressed = false;
    for (const t of typeOrder) {
      const list = byType.get(t);
      if (round < list.length) { queue.push(list[round]); progressed = true; }
    }
    if (!progressed) break;
    round++;
  }

  const chosen = [];
  const usedParts = new Set();
  for (const minDist of [72, 62, 52, 42]) {
    for (const c of queue) {
      if (chosen.length >= planned) break;
      const key = `${items.indexOf(c.item)}:${c.part}`;
      if (usedParts.has(key)) continue;
      // Satu item kecil (orang/kucing) cukup satu perbedaan; tenda dan
      // latar boleh beberapa karena bagiannya berjauhan.
      const sameItem = chosen.filter((d) => d.item === c.item).length;
      const cap = (c.item.kind === 'tent' || c.item.kind === 'backdrop' || c.item.kind === 'lights') ? 2 : 1;
      if (sameItem >= cap) continue;
      if (chosen.some((d) => Math.hypot(d.cx - c.cx, d.cy - c.cy) < minDist)) continue;
      chosen.push(c);
      usedParts.add(key);
    }
    if (chosen.length >= planned) break;
  }

  if (chosen.length !== planned) {
    throw new Error(
      `level ${levelIndex + 1}: perbedaan terpasang ${chosen.length}, direncanakan ${planned}`);
  }

  const diffs = chosen.map((c, i) => {
    c.item.muts[c.part] = { type: c.type, ...c.data };
    return {
      id: i, x: c.cx, y: c.cy, r: c.r, type: c.type,
      label: LABEL[c.type], found: false,
    };
  });

  return { level, levelIndex, items, diffs, planned };
}

// Ringkasan rencana semua level untuk verifikasi programatis (driver uji).
export function planSummary(seed) {
  return LEVELS.map((level, i) => {
    const scene = buildScene(seed, i);
    const types = {};
    for (const d of scene.diffs) types[d.type] = (types[d.type] || 0) + 1;
    return { level: i + 1, name: level.name, planned: level.diffs, planted: scene.diffs.length, types };
  });
}

export { PANEL_W, PANEL_H };
