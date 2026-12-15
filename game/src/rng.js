// rng.js — pengacak deterministik per seed.
// Seluruh adegan, pilihan perbedaan, dan urutan autopilot diturunkan dari
// seed yang sama, jadi satu seed selalu menghasilkan permainan yang sama
// persis. Itu yang membuat playthrough headless bisa diverifikasi.

// Hash string/angka menjadi uint32 (FNV-1a) supaya seed dari URL bebas bentuk.
export function hashSeed(value) {
  const s = String(value ?? 'lentera');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Mulberry32: kecil, cepat, dan cukup rata untuk penempatan elemen adegan.
export function makeRng(seed) {
  let a = hashSeed(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // Bilangan bulat inklusif [lo, hi].
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    // Float dalam [lo, hi).
    range(lo, hi) { return lo + next() * (hi - lo); },
    // Ambil satu elemen acak.
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    // Acak urutan salinan array (Fisher–Yates), array asal tidak diubah.
    shuffled(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance(p) { return next() < p; },
  };
}

// RNG turunan untuk satu level: seed permainan + nomor level, supaya
// mengulang level yang sama selalu memberi adegan yang sama.
export function levelRng(seed, levelIndex) {
  return makeRng(`${seed}::level::${levelIndex}`);
}
