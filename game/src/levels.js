// levels.js — enam level pasar malam, dari gerbang yang lengang sampai
// puncak keramaian. Jumlah perbedaan naik 5 → 12, waktu per level longgar
// di awal lalu makin ketat, dan palet langit/aksen bergeser tiap level
// supaya tiap adegan terasa tempat yang berbeda.

export const PANEL_W = 606;
export const PANEL_H = 540;

export const LEVELS = [
  {
    name: 'Gerbang Pasar',
    subtitle: 'Baru buka, lampu baru menyala',
    diffs: 5,
    time: 150,
    crowd: 4,
    ferris: 0.55,       // skala bianglala latar
    sky: ['#1b1040', '#3b1d63', '#7a2e5e'],
    accent: '#ffb347',
    tentA: '#e4572e', tentB: '#f2e8cf',
    ground: '#241239',
  },
  {
    name: 'Warung Kopi',
    subtitle: 'Aroma kopi dan gorengan',
    diffs: 6,
    time: 150,
    crowd: 5,
    ferris: 0.65,
    sky: ['#101a3d', '#27356e', '#5e2a63'],
    accent: '#ffd166',
    tentA: '#2a9d8f', tentB: '#f4f1de',
    ground: '#1a1430',
  },
  {
    name: 'Bianglala',
    subtitle: 'Di bawah roda raksasa',
    diffs: 8,
    time: 170,
    crowd: 6,
    ferris: 1.0,
    sky: ['#160b38', '#3d1a6e', '#93336b'],
    accent: '#ff8fab',
    tentA: '#ef476f', tentB: '#fff3e2',
    ground: '#221036',
  },
  {
    name: 'Kios Mainan',
    subtitle: 'Balon, boneka, dan kincir kertas',
    diffs: 9,
    time: 180,
    crowd: 7,
    ferris: 0.8,
    sky: ['#0d1b3e', '#1f3a72', '#6a2c70'],
    accent: '#7bf1a8',
    tentA: '#4361ee', tentB: '#f8f9fa',
    ground: '#161233',
  },
  {
    name: 'Panggung Dangdut',
    subtitle: 'Speaker besar, lampu sorot',
    diffs: 11,
    time: 200,
    crowd: 8,
    ferris: 0.7,
    sky: ['#1d0a36', '#4a1460', '#a4133c'],
    accent: '#ffe45e',
    tentA: '#9d4edd', tentB: '#ffe5ec',
    ground: '#200f33',
  },
  {
    name: 'Puncak Keramaian',
    subtitle: 'Semua lampu menyala sekaligus',
    diffs: 12,
    time: 210,
    crowd: 9,
    ferris: 1.05,
    sky: ['#12082e', '#341463', '#8e2a6b'],
    accent: '#ffb703',
    tentA: '#fb8500', tentB: '#fff8e7',
    ground: '#1e0f30',
  },
];

// Jenis perbedaan yang bisa ditanam. Label dipakai di layar hasil dan
// untuk verifikasi programatis jumlah per jenis.
export const DIFF_TYPES = [
  'hilang',   // objek ada di kiri, hilang di kanan
  'tambah',   // objek hanya ada di kanan
  'warna',    // warna objek berubah
  'angka',    // angka harga berubah
  'teks',     // tulisan papan berubah
  'geser',    // posisi objek bergeser
  'lampu',    // lampu menyala ↔ padam
  'bayangan', // bayangan berubah arah/panjang
];

// Palet warna cerah untuk balon, bendera, baju pengunjung, dan lampion.
export const BRIGHT = [
  '#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff8fab',
  '#f78c6b', '#a7c957', '#4cc9f0', '#f15bb5', '#fee440',
];

export const SKIN = ['#8d5524', '#a9713f', '#c68642', '#e0ac69', '#f1c27d'];
export const SHIRTS = [
  '#e4572e', '#2a9d8f', '#4361ee', '#ef476f', '#f4a261',
  '#6a4c93', '#1982c4', '#8ac926', '#ffca3a', '#5e503f',
];

export const FOODS = [
  'SATE', 'BAKSO', 'MIE AYAM', 'ES TEH', 'KOPI', 'GORENGAN',
  'NASI UDUK', 'SIOMAY', 'CILOK', 'MARTABAK', 'SOTO', 'PECEL',
];
export const GOODS = [
  'MAINAN', 'BALON', 'BONEKA', 'KINCIR', 'LAYANGAN', 'TOPENG',
  'KERAJINAN', 'BAJU', 'SEPATU', 'JAMU', 'BUAH', 'KUE',
];
