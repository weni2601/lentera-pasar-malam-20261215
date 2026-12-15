// audio.js — bunyi hasil sintesis WebAudio, tanpa berkas suara.
// Konteks audio baru dibuat pada interaksi pertama (aturan autoplay
// peramban); semua bunyi adalah osilator pendek dengan selubung gain.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

// Satu nada: frekuensi awal→akhir, bentuk gelombang, durasi, volume.
function tone(freqFrom, freqTo, type, dur, vol, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  // Ketukan UI biasa.
  click() { tone(660, 520, 'triangle', 0.07, 0.12); },
  // Ketemu: arpeggio naik, makin tinggi mengikuti kombo.
  found(combo = 1) {
    const base = 523 * Math.pow(1.059, Math.min(combo - 1, 8));
    tone(base, base, 'sine', 0.14, 0.2);
    tone(base * 1.25, base * 1.25, 'sine', 0.16, 0.2, 0.07);
    tone(base * 1.5, base * 1.5, 'triangle', 0.22, 0.22, 0.14);
  },
  // Salah: dengung rendah dua nada.
  wrong() {
    tone(196, 147, 'square', 0.16, 0.07);
    tone(147, 110, 'square', 0.2, 0.07, 0.1);
  },
  // Petunjuk: lonceng kecil.
  hint() {
    tone(1318, 1318, 'sine', 0.3, 0.14);
    tone(1760, 1760, 'sine', 0.36, 0.1, 0.09);
  },
  // Level selesai: fanfare pendek.
  levelClear() {
    [523, 659, 784, 1046].forEach((f, i) =>
      tone(f, f, 'triangle', 0.24, 0.18, i * 0.11));
  },
  // Tamat semua level: jingle lebih panjang.
  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
      tone(f, f, 'triangle', 0.3, 0.18, i * 0.13));
    tone(1568, 1568, 'sine', 0.6, 0.14, 0.95);
  },
  // Waktu habis.
  timeout() {
    tone(392, 392, 'triangle', 0.2, 0.14);
    tone(330, 330, 'triangle', 0.2, 0.14, 0.18);
    tone(262, 196, 'triangle', 0.4, 0.14, 0.36);
  },
  // Detik terakhir timer.
  tick() { tone(1046, 1046, 'sine', 0.05, 0.06); },
};
