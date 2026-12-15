// main.js — keadaan permainan, masukan, HUD, dan layar Lentera Pasar Malam.
//
// Dua panel adegan yang sama dilukis berdampingan; panel kanan membawa
// mutasi perbedaan (lihat scene.js). Klik di panel mana pun menandai
// perbedaan di kedua panel. Enam level, timer, kombo, petunjuk terbatas,
// penalti klik salah, jeda, bisu, kursor keyboard, dan layar hasil.
//
// Mode uji lewat query string:
//   ?seed=123        adegan deterministik dari seed itu
//   ?demo=123        autopilot menyelesaikan semua level (playthrough uji)
//   ?shot=cover      panggung tangkapan layar: cover|hint|final|victory

import { LEVELS, PANEL_W, PANEL_H } from './levels.js';
import { buildScene, planSummary } from './scene.js';
import { paintScene } from './paint.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { makeRng } from './rng.js';

const W = 1280;
const H = 720;
const PANEL_Y = 104;
const PANEL_X = [24, 650];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const demoSeed = params.get('demo');
let seed = params.get('seed') || demoSeed || String(1000 + Math.floor(Math.random() * 9000));

// ---------- keadaan ----------

const G = {
  screen: 'title',          // title | playing | paused | clear | timeout | victory
  levelIndex: 0,
  scene: null,
  score: 0,
  levelStartScore: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  levelMistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  hintCooldownUntil: 0,
  hintTarget: null,         // {x, y, until}
  timerLeft: 0,
  timeUsed: 0,
  stars: [],                // bintang per level yang selesai
  totalFound: 0,
  particles: [],
  floaters: [],
  wrongMarks: [],
  shakeUntil: 0,
  pendingClearAt: 0,
  clearInfo: null,
  cursor: { x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  mouse: { x: -1, y: -1, panel: -1 },
  message: '',
  messageUntil: 0,
  lastTickSecond: -1,
  unlocked: loadUnlocked(),
  demoNextAt: 0,
  demoPanel: 0,
};

let now = 0;                // jam permainan (ms), dibekukan saat shot
let lastFrame = performance.now();

function loadUnlocked() {
  try {
    const v = parseInt(localStorage.getItem('lentera-unlocked') || '0', 10);
    return Number.isFinite(v) ? Math.min(Math.max(v, 0), LEVELS.length - 1) : 0;
  } catch { return 0; }
}
function saveUnlocked() {
  try { localStorage.setItem('lentera-unlocked', String(G.unlocked)); } catch { /* abaikan */ }
}

function remaining() {
  return G.scene ? G.scene.diffs.filter((d) => !d.found).length : 0;
}
function foundCount() {
  return G.scene ? G.scene.diffs.filter((d) => d.found).length : 0;
}

// ---------- alur permainan ----------

function startLevel(index, keepScore = true) {
  G.levelIndex = index;
  G.scene = buildScene(seed, index);
  if (!keepScore) { G.score = 0; G.stars = []; G.totalFound = 0; G.mistakes = 0; G.timeUsed = 0; G.bestCombo = 0; }
  G.levelStartScore = G.score;
  G.combo = 0;
  G.levelMistakes = 0;
  G.hintsLeft = 3;
  G.hintsUsed = 0;
  G.hintCooldownUntil = 0;
  G.hintTarget = null;
  G.timerLeft = G.scene.level.time;
  G.particles = [];
  G.floaters = [];
  G.wrongMarks = [];
  G.pendingClearAt = 0;
  G.lastTickSecond = -1;
  G.screen = 'playing';
  say(`Level ${index + 1}: ${G.scene.level.name} — temukan ${G.scene.diffs.length} perbedaan!`, 2600);
}

function say(text, ms = 2000) {
  G.message = text;
  G.messageUntil = now + ms;
}

function burst(x, y, colors) {
  for (const px of PANEL_X) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 40 + Math.random() * 130;
      G.particles.push({
        x: px + x, y: PANEL_Y + y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
        life: 0, ttl: 620 + Math.random() * 380,
        color: colors[i % colors.length],
        r: 2 + Math.random() * 3.2,
      });
    }
  }
}

function tryMark(x, y) {
  if (G.screen !== 'playing' || G.pendingClearAt) return;
  let best = null;
  let bestDist = Infinity;
  for (const d of G.scene.diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r + 12 && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) {
    best.found = true;
    best.foundAt = now;
    G.combo++;
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    G.totalFound++;
    const points = 100 + 25 * (G.combo - 1);
    G.score += points;
    burst(best.x, best.y, ['#ffd166', '#06d6a0', '#ff8fab', '#fff3d6']);
    G.floaters.push({ x: best.x, y: best.y - 34, text: `+${points}`, born: now });
    sfx.found(G.combo);
    if (remaining() === 0) {
      G.pendingClearAt = now + 950;
      say('Semua perbedaan ketemu!', 1400);
    } else {
      say(G.combo >= 3 ? `Kombo x${G.combo}! Sisa ${remaining()}` : `Ketemu! Sisa ${remaining()}`, 1300);
    }
  } else {
    G.mistakes++;
    G.levelMistakes++;
    G.combo = 0;
    G.timerLeft = Math.max(0, G.timerLeft - 3);
    G.score = Math.max(G.levelStartScore, G.score - 50);
    G.shakeUntil = now + 320;
    G.wrongMarks.push({ x, y, born: now });
    sfx.wrong();
    say('Bukan di situ — −3 detik', 1300);
    if (G.timerLeft <= 0) timeoutLevel();
  }
}

function useHint() {
  if (G.screen !== 'playing' || G.pendingClearAt) return;
  if (G.hintsLeft <= 0) { say('Petunjuk habis di level ini', 1400); return; }
  if (now < G.hintCooldownUntil) {
    say(`Petunjuk siap dalam ${Math.ceil((G.hintCooldownUntil - now) / 1000)} detik`, 1200);
    return;
  }
  const open = G.scene.diffs.filter((d) => !d.found);
  if (!open.length) return;
  const rng = makeRng(`${seed}::hint::${G.levelIndex}::${G.hintsUsed}`);
  const target = open[Math.floor(rng.next() * open.length)];
  G.hintTarget = { x: target.x, y: target.y, until: now + 2400 };
  G.hintsLeft--;
  G.hintsUsed++;
  G.hintCooldownUntil = now + 8000;
  sfx.hint();
  say('Petunjuk: ikuti lingkaran berdenyut', 1800);
}

function finishLevel() {
  const timeBonus = Math.round(G.timerLeft) * 5;
  G.score += timeBonus;
  const stars = G.levelMistakes <= 1 && G.hintsUsed === 0 ? 3
    : G.levelMistakes <= 4 ? 2 : 1;
  G.stars[G.levelIndex] = Math.max(G.stars[G.levelIndex] || 0, stars);
  G.clearInfo = {
    stars, timeBonus,
    mistakes: G.levelMistakes,
    hintsUsed: G.hintsUsed,
    timeLeft: Math.round(G.timerLeft),
    diffs: G.scene.diffs.length,
  };
  G.unlocked = Math.max(G.unlocked, Math.min(G.levelIndex + 1, LEVELS.length - 1));
  saveUnlocked();
  if (G.levelIndex === LEVELS.length - 1) {
    G.screen = 'victory';
    sfx.victory();
    if (demoSeed) window.__demoDone = true;
  } else {
    G.screen = 'clear';
    sfx.levelClear();
  }
}

function timeoutLevel() {
  G.screen = 'timeout';
  G.score = G.levelStartScore;
  sfx.timeout();
}

// ---------- pembaruan ----------

function update(dt) {
  if (G.screen === 'playing') {
    if (!G.pendingClearAt) {
      G.timerLeft -= dt / 1000;
      G.timeUsed += dt / 1000;
      const sec = Math.ceil(G.timerLeft);
      if (sec <= 10 && sec > 0 && sec !== G.lastTickSecond) {
        G.lastTickSecond = sec;
        sfx.tick();
      }
      if (G.timerLeft <= 0) { G.timerLeft = 0; timeoutLevel(); }
    } else if (now >= G.pendingClearAt) {
      G.pendingClearAt = 0;
      finishLevel();
    }
  }
  for (const p of G.particles) {
    p.life += dt;
    p.x += (p.vx * dt) / 1000;
    p.y += (p.vy * dt) / 1000;
    p.vy += (340 * dt) / 1000;
  }
  G.particles = G.particles.filter((p) => p.life < p.ttl);
  G.floaters = G.floaters.filter((f) => now - f.born < 1100);
  G.wrongMarks = G.wrongMarks.filter((m) => now - m.born < 720);
  if (G.hintTarget && now > G.hintTarget.until) G.hintTarget = null;

  // Autopilot uji: klik perbedaan berikutnya, lanjut level sendiri.
  if (demoSeed && !shotMode) {
    if (G.screen === 'title') startLevel(0, false);
    else if (G.screen === 'clear' && now >= G.demoNextAt) startLevel(G.levelIndex + 1);
    else if (G.screen === 'playing' && !G.pendingClearAt && now >= G.demoNextAt) {
      const next = G.scene.diffs.find((d) => !d.found);
      if (next) {
        G.demoPanel = 1 - G.demoPanel;
        G.mouse = { x: next.x, y: next.y, panel: G.demoPanel };
        tryMark(next.x, next.y);
        G.demoNextAt = now + 300;
      }
    } else if (G.screen === 'clear') {
      G.demoNextAt = now + 500;
    }
  }
}

// ---------- menggambar: kerangka ----------

function rr(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function text(str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

const buttons = [];   // {x,y,w,h,label,action,disabled,sub}
function button(x, y, w, h, label, action, opts = {}) {
  buttons.push({ x, y, w, h, label, action, ...opts });
  const hov = G.mouse.absX >= x && G.mouse.absX <= x + w
    && G.mouse.absY >= y && G.mouse.absY <= y + h;
  rr(x, y, w, h, 12, opts.disabled ? (opts.solid ? 'rgba(52,42,84,.94)' : 'rgba(90,80,120,.45)')
    : opts.primary ? (hov ? '#ff9e4f' : '#f4842c')
    : opts.solid ? (hov ? '#4a2a78' : '#37205e')
    : hov ? 'rgba(255,214,165,.28)' : 'rgba(255,214,165,.14)');
  ctx.strokeStyle = opts.primary ? '#ffd9a8' : 'rgba(255,214,165,.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.stroke();
  if (opts.cooldown) {   // isian cooldown petunjuk
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,209,102,.35)';
    ctx.fillRect(x, y, w * opts.cooldown, h);
    ctx.restore();
  }
  text(label, x + w / 2, y + h / 2 - (opts.sub ? 8 : 0), opts.size || 17,
    opts.disabled ? 'rgba(230,225,245,.5)' : opts.primary ? '#2a1400' : '#ffe9c9');
  if (opts.sub) text(opts.sub, x + w / 2, y + h / 2 + 13, 12, 'rgba(255,233,201,.75)', 'center', 'normal');
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d0f3d');
  g.addColorStop(1, '#12081f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Rangkaian lampu kecil di tepi atas sebagai bingkai.
  for (let i = 0; i < 32; i++) {
    const x = 20 + i * 40;
    const y = 6 + Math.sin((i / 31) * Math.PI) * 5;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = ['#ffd166', '#ff8fab', '#06d6a0', '#4cc9f0'][i % 4];
    ctx.globalAlpha = 0.75;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawPanels() {
  const shake = now < G.shakeUntil
    ? Math.sin((G.shakeUntil - now) / 18) * 5 : 0;
  for (let v = 0; v < 2; v++) {
    const px = PANEL_X[v] + shake;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, PANEL_Y, PANEL_W, PANEL_H, 14);
    ctx.clip();
    ctx.translate(px, PANEL_Y);
    paintScene(ctx, G.scene, v, now);
    drawMarkers(v);
    ctx.restore();
    ctx.strokeStyle = v === 0 ? 'rgba(255,209,102,.8)' : 'rgba(255,143,171,.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(px, PANEL_Y, PANEL_W, PANEL_H, 14);
    ctx.stroke();
    // Label panel.
    rr(px + 12, PANEL_Y + 12, 86, 26, 13, 'rgba(18,8,31,.72)');
    text(v === 0 ? 'ASLI' : 'UBAHAN', px + 55, PANEL_Y + 26, 13,
      v === 0 ? '#ffd166' : '#ff8fab');
  }
}

function drawMarkers(panel) {
  // Penanda perbedaan yang sudah ketemu: lingkaran beranimasi di kedua panel.
  for (const d of G.scene.diffs) {
    if (!d.found) continue;
    const age = now - (d.foundAt || 0);
    const pop = age < 380 ? 1 + 0.85 * (1 - age / 380) ** 2 : 1;
    const pulse = 1 + Math.sin(now / 420 + d.id) * 0.045;
    const r = Math.max(24, d.r) * pop * pulse;
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#06d6a0';
    ctx.fill();
  }
  // Petunjuk berdenyut.
  if (G.hintTarget) {
    const h = G.hintTarget;
    for (let i = 0; i < 2; i++) {
      const phase = ((now / 700) + i * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 16 + phase * 34, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,209,102,${0.9 - phase * 0.75})`;
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(h.x, h.y, 15, 0, Math.PI * 2);
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Tanda salah memudar.
  for (const m of G.wrongMarks) {
    const a = 1 - (now - m.born) / 720;
    ctx.strokeStyle = `rgba(255,70,85,${a})`;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13);
    ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13);
    ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  // Cincin hover tetikus + kursor keyboard, dicerminkan ke kedua panel.
  const ring = (x, y, color) => {
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  if (G.screen === 'playing' && G.mouse.panel >= 0 && !demoSeed) {
    ring(G.mouse.x, G.mouse.y, 'rgba(255,255,255,.65)');
  }
  if (G.screen === 'playing' && G.cursor.visible) {
    ring(G.cursor.x, G.cursor.y, '#ffd166');
    ctx.strokeStyle = 'rgba(255,209,102,.8)';
    ctx.lineWidth = 2;
    for (const [dx, dy] of [[-26, 0], [26, 0], [0, -26], [0, 26]]) {
      ctx.beginPath();
      ctx.moveTo(G.cursor.x + dx * 0.72, G.cursor.y + dy * 0.72);
      ctx.lineTo(G.cursor.x + dx, G.cursor.y + dy);
      ctx.stroke();
    }
  }
  void panel;
}

function drawHud() {
  const level = G.scene.level;
  // Kiri: level + nama tempat.
  text(`LEVEL ${G.levelIndex + 1} / ${LEVELS.length}`, 26, 34, 15, '#ff8fab', 'left');
  text(level.name, 26, 62, 27, '#fff3d6', 'left');
  text(level.subtitle, 26, 86, 13.5, 'rgba(255,233,201,.72)', 'left', 'normal');

  // Tengah: penghitung sisa BESAR + pips kemajuan.
  const sisa = remaining();
  rr(W / 2 - 158, 20, 316, 68, 16, 'rgba(255,209,102,.13)');
  ctx.strokeStyle = 'rgba(255,209,102,.65)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 158, 20, 316, 68, 16);
  ctx.stroke();
  text('SISA PERBEDAAN', W / 2 - 52, 54, 17, '#ffd166');
  text(String(sisa), W / 2 + 78, 54, 52, sisa === 0 ? '#06d6a0' : '#ffffff');
  const total = G.scene.diffs.length;
  const pipGap = 17;
  const pipX = W / 2 - ((total - 1) * pipGap) / 2;
  G.scene.diffs.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(pipX + i * pipGap, 80, 5.4, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? '#06d6a0' : 'rgba(255,255,255,.28)';
    ctx.fill();
    if (d.found) {
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  });

  // Kanan: skor, kombo, timer angka.
  text('SKOR', W - 26, 32, 14, '#ff8fab', 'right');
  text(G.score.toLocaleString('id-ID'), W - 26, 58, 30, '#fff3d6', 'right');
  if (G.combo >= 2) text(`KOMBO x${G.combo}`, W - 150, 58, 19, '#06d6a0', 'right');
  const t = Math.max(0, Math.ceil(G.timerLeft));
  const mm = Math.floor(t / 60);
  const ss = String(t % 60).padStart(2, '0');
  text(`⏱ ${mm}:${ss}`, W - 26, 86, 17, t <= 15 ? '#ff4655' : '#ffe9c9', 'right');

  // Batang timer di bawah HUD.
  const frac = Math.max(0, G.timerLeft / level.time);
  rr(24, 94, W - 48, 5, 2.5, 'rgba(255,255,255,.14)');
  rr(24, 94, (W - 48) * frac, 5, 2.5, frac < 0.12 ? '#ff4655' : frac < 0.3 ? '#ffb347' : '#06d6a0');
}

function drawBottomBar() {
  const y = 658;
  const cd = G.hintCooldownUntil > now
    ? 1 - (G.hintCooldownUntil - now) / 8000 : 0;
  button(24, y, 196, 46, `💡 Petunjuk (${G.hintsLeft})`, useHint,
    { disabled: G.hintsLeft <= 0, cooldown: cd, sub: 'tombol H' });
  button(234, y, 132, 46, '⏸ Jeda', togglePause, { sub: 'tombol P' });
  button(380, y, 150, 46, isMuted() ? '🔇 Bisu' : '🔊 Suara', () => { toggleMute(); sfx.click(); },
    { sub: 'tombol M' });
  button(544, y, 150, 46, '↺ Ulang Level', () => { G.score = G.levelStartScore; startLevel(G.levelIndex); },
    { sub: 'tombol R' });
  button(708, y, 122, 46, '☰ Menu', () => { G.screen = 'title'; sfx.click(); });
  // Pesan / petunjuk cara main di kanan bawah.
  if (now < G.messageUntil && G.message) {
    text(G.message, W - 26, y + 23, 17.5, '#ffd166', 'right');
  } else {
    text('Klik perbedaan di panel mana pun · panah + Enter juga bisa',
      W - 26, y + 23, 14.5, 'rgba(255,233,201,.66)', 'right', 'normal');
  }
  for (const f of G.floaters) {
    const age = now - f.born;
    ctx.globalAlpha = 1 - age / 1100;
    for (const px of PANEL_X) {
      text(f.text, px + f.x, PANEL_Y + f.y - age * 0.045, 24, '#06d6a0');
    }
    ctx.globalAlpha = 1;
  }
  for (const p of G.particles) {
    ctx.globalAlpha = 1 - p.life / p.ttl;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function togglePause() {
  if (G.screen === 'playing') { G.screen = 'paused'; sfx.click(); }
  else if (G.screen === 'paused') { G.screen = 'playing'; sfx.click(); }
}

// ---------- layar-layar ----------

function drawTitle() {
  // Adegan level 1 sebagai latar, digelapkan.
  if (!G.scene) G.scene = buildScene(seed, 0);
  for (let v = 0; v < 2; v++) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(PANEL_X[v], PANEL_Y, PANEL_W, PANEL_H, 14);
    ctx.clip();
    ctx.translate(PANEL_X[v], PANEL_Y);
    paintScene(ctx, G.scene, v, now);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(14,5,28,.62)';
  ctx.fillRect(0, 0, W, H);

  text('🏮 LENTERA PASAR MALAM 🏮', W / 2, 92, 52, '#ffd166');
  text('Cari perbedaan di antara dua gambar pasar malam yang nyaris sama',
    W / 2, 132, 19, '#ffe9c9', 'center', 'normal');

  rr(W / 2 - 340, 162, 680, 150, 18, 'rgba(29,15,61,.88)');
  ctx.strokeStyle = 'rgba(255,209,102,.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 340, 162, 680, 150, 18);
  ctx.stroke();
  const lines = [
    '👀  Bandingkan panel ASLI dan UBAHAN, klik detail yang berbeda.',
    '🎯  6 level: 5 sampai 12 perbedaan — objek hilang, warna, angka harga,',
    '      posisi bergeser, lampu padam, bayangan berubah, dan lainnya.',
    '⚠️  Klik salah −3 detik · 💡 petunjuk 3× per level · kombo melipat skor.',
    '⌨️  Panah + Enter menandai · H petunjuk · P jeda · M bisu.',
  ];
  lines.forEach((line, i) =>
    text(line, W / 2 - 308, 192 + i * 27, 17, '#fff3d6', 'left', 'normal'));

  text('PILIH LEVEL', W / 2, 348, 15, '#ff8fab');
  LEVELS.forEach((level, i) => {
    const x = W / 2 - 450 + i * 154;
    const locked = i > G.unlocked;
    const stars = G.stars[i] || 0;
    button(x, 368, 140, 86, locked ? '🔒' : `Level ${i + 1}`,
      () => { if (!locked) { sfx.click(); startLevel(i, false); } },
      {
        disabled: locked, size: 19, solid: true,
        sub: locked ? 'terkunci' : `${level.name} · ${level.diffs} beda${stars ? ` · ${'★'.repeat(stars)}` : ''}`,
      });
  });

  button(W / 2 - 150, 492, 300, 62, '▶  MULAI MAIN', () => { sfx.click(); startLevel(0, false); },
    { primary: true, size: 24 });
  rr(W / 2 - 430, 574, 860, 62, 14, 'rgba(18,8,31,.78)');
  text(`Seed adegan: ${seed} — seed yang sama selalu memberi permainan yang sama`,
    W / 2, 592, 14, 'rgba(255,233,201,.75)', 'center', 'normal');
  text('Selesaikan level untuk membuka level berikutnya. Semakin sedikit salah & petunjuk, semakin banyak bintang.',
    W / 2, 620, 14, 'rgba(255,233,201,.6)', 'center', 'normal');
}

function drawCard(title, titleColor) {
  ctx.fillStyle = 'rgba(14,5,28,.66)';
  ctx.fillRect(0, 0, W, H);
  rr(W / 2 - 300, 168, 600, 384, 22, 'rgba(29,15,61,.96)');
  ctx.strokeStyle = 'rgba(255,209,102,.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 300, 168, 600, 384, 22);
  ctx.stroke();
  text(title, W / 2, 222, 40, titleColor);
}

function drawStars(cx, cy, earned, size = 34) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 1.7);
    ctx.font = `${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i < earned ? '#ffd166' : 'rgba(255,255,255,.22)';
    ctx.fillText('★', x, cy);
  }
}

function statLine(label, value, y) {
  text(label, W / 2 - 190, y, 18, 'rgba(255,233,201,.8)', 'left', 'normal');
  text(value, W / 2 + 190, y, 19, '#fff3d6', 'right');
}

function drawClear() {
  drawPanels();
  drawHud();
  const info = G.clearInfo;
  drawCard(`Level ${G.levelIndex + 1} Selesai! 🎉`, '#06d6a0');
  drawStars(W / 2, 282, info.stars, 40);
  statLine('Perbedaan ditemukan', `${info.diffs} / ${info.diffs}`, 336);
  statLine('Sisa waktu', `${info.timeLeft} detik`, 370);
  statLine('Bonus kecepatan', `+${info.timeBonus}`, 404);
  statLine('Klik salah · petunjuk dipakai', `${info.mistakes} · ${info.hintsUsed}`, 438);
  statLine('Skor sementara', G.score.toLocaleString('id-ID'), 472);
  button(W / 2 - 262, 496, 250, 54, '↺ Ulang Level',
    () => { G.score = G.levelStartScore; startLevel(G.levelIndex); }, { size: 18 });
  button(W / 2 + 12, 496, 250, 54, `Level ${G.levelIndex + 2} ▶`,
    () => { sfx.click(); startLevel(G.levelIndex + 1); }, { primary: true, size: 19 });
}

function drawTimeout() {
  drawPanels();
  drawHud();
  drawCard('Waktu Habis ⏰', '#ff8fab');
  text(`Masih ada ${remaining()} perbedaan yang belum ketemu di ${G.scene.level.name}.`,
    W / 2, 292, 19, '#ffe9c9', 'center', 'normal');
  text('Petunjuk bisa menolong, dan kombo temuan beruntun melipat skor.',
    W / 2, 326, 16.5, 'rgba(255,233,201,.75)', 'center', 'normal');
  drawStars(W / 2, 386, 0, 36);
  button(W / 2 - 262, 462, 250, 56, '☰ Menu', () => { G.screen = 'title'; sfx.click(); }, { size: 18 });
  button(W / 2 + 12, 462, 250, 56, '↺ Coba Lagi',
    () => { sfx.click(); startLevel(G.levelIndex); }, { primary: true, size: 19 });
}

function drawPaused() {
  drawPanels();
  drawHud();
  drawCard('Jeda ⏸', '#ffd166');
  text(`${G.scene.level.name} — sisa ${remaining()} perbedaan, skor ${G.score.toLocaleString('id-ID')}.`,
    W / 2, 300, 19, '#ffe9c9', 'center', 'normal');
  button(W / 2 - 150, 356, 300, 58, '▶ Lanjut Main', togglePause, { primary: true, size: 20 });
  button(W / 2 - 150, 430, 300, 54, '↺ Ulang Level',
    () => { G.score = G.levelStartScore; startLevel(G.levelIndex); }, { size: 18 });
  button(W / 2 - 150, 498, 300, 54, '☰ Menu Utama',
    () => { G.screen = 'title'; sfx.click(); }, { size: 18 });
}

function drawVictory() {
  drawPanels();
  drawHud();
  const totalStars = G.stars.reduce((a, b) => a + (b || 0), 0);
  drawCard('Pasar Malam Tamat! 🏆', '#ffd166');
  drawStars(W / 2, 278, Math.min(3, Math.round(totalStars / 6)), 40);
  statLine('Total bintang', `${totalStars} / ${LEVELS.length * 3} ★`, 330);
  statLine('Perbedaan ditemukan', String(G.totalFound), 364);
  statLine('Kombo terbaik', `x${G.bestCombo}`, 398);
  statLine('Klik salah total', String(G.mistakes), 432);
  statLine('SKOR AKHIR', G.score.toLocaleString('id-ID'), 470);
  button(W / 2 - 262, 496, 250, 54, '☰ Menu', () => { G.screen = 'title'; sfx.click(); }, { size: 18 });
  button(W / 2 + 12, 496, 250, 54, '🎲 Seed Acak Lagi', () => {
    seed = String(1000 + Math.floor(Math.random() * 9000));
    sfx.click();
    startLevel(0, false);
  }, { primary: true, size: 18 });
}

function draw() {
  buttons.length = 0;
  drawBackground();
  if (G.screen === 'title') {
    drawTitle();
  } else if (G.screen === 'clear') {
    drawClear();
  } else if (G.screen === 'timeout') {
    drawTimeout();
  } else if (G.screen === 'paused') {
    drawPaused();
  } else if (G.screen === 'victory') {
    drawVictory();
  } else {
    drawPanels();
    drawHud();
    drawBottomBar();
  }
}

// ---------- masukan ----------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPos(event);
  G.mouse.x = p.x;
  G.mouse.y = p.y;
  G.mouse.panel = -1;
  for (let v = 0; v < 2; v++) {
    if (p.x >= PANEL_X[v] && p.x <= PANEL_X[v] + PANEL_W
        && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      G.mouse.panel = v;
      G.mouse.x = p.x - PANEL_X[v];
      G.mouse.y = p.y - PANEL_Y;
      G.mouse.absX = p.x;
      G.mouse.absY = p.y;
      return;
    }
  }
  G.mouse.absX = p.x;
  G.mouse.absY = p.y;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  for (const b of buttons) {
    if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (G.screen !== 'playing') return;
  for (let v = 0; v < 2; v++) {
    if (p.x >= PANEL_X[v] && p.x <= PANEL_X[v] + PANEL_W
        && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      G.cursor.visible = false;
      tryMark(p.x - PANEL_X[v], p.y - PANEL_Y);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') { toggleMute(); return; }
  if (G.screen === 'title' && (key === 'Enter' || key === ' ')) {
    event.preventDefault();
    startLevel(0, false);
    return;
  }
  if (key === 'p' || key === 'P' || key === 'Escape') { togglePause(); return; }
  if (G.screen !== 'playing') return;
  const step = event.shiftKey ? 28 : 13;
  if (key.startsWith('Arrow')) {
    event.preventDefault();
    G.cursor.visible = true;
    if (key === 'ArrowLeft') G.cursor.x -= step;
    if (key === 'ArrowRight') G.cursor.x += step;
    if (key === 'ArrowUp') G.cursor.y -= step;
    if (key === 'ArrowDown') G.cursor.y += step;
    G.cursor.x = Math.max(8, Math.min(PANEL_W - 8, G.cursor.x));
    G.cursor.y = Math.max(8, Math.min(PANEL_H - 8, G.cursor.y));
  } else if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    if (G.cursor.visible) tryMark(G.cursor.x, G.cursor.y);
  } else if (key === 'h' || key === 'H') {
    useHint();
  } else if (key === 'r' || key === 'R') {
    G.score = G.levelStartScore;
    startLevel(G.levelIndex);
  }
});

// ---------- panggung tangkapan layar ----------

function stageShot(name) {
  now = 4200;   // jam beku: animasi penanda pada fase yang enak dilihat
  const markFound = (count) => {
    // Pilih perbedaan yang tersebar supaya penanda tidak menumpuk.
    const sorted = G.scene.diffs.slice().sort((a, b) => a.x - b.x);
    const step = sorted.length / count;
    for (let i = 0; i < count; i++) {
      const d = sorted[Math.floor(i * step)];
      d.found = true;
      d.foundAt = now - 900 - i * 130;
      G.totalFound++;
    }
  };
  if (name === 'cover') {
    startLevel(3, false);
    markFound(5);
    G.score = 2450; G.combo = 3; G.bestCombo = 3; G.timerLeft = 132;
    say('Kombo x3! Sisa 4', 60000);
  } else if (name === 'hint') {
    startLevel(1, false);
    markFound(2);
    const open = G.scene.diffs.find((d) => !d.found);
    G.hintTarget = { x: open.x, y: open.y, until: now + 60000 };
    G.hintsLeft = 2; G.hintsUsed = 1;
    G.hintCooldownUntil = now + 5200;
    G.score = 850; G.timerLeft = 108;
    say('Petunjuk: ikuti lingkaran berdenyut', 60000);
  } else if (name === 'final') {
    startLevel(5, false);
    markFound(7);
    G.score = 5125; G.combo = 4; G.bestCombo = 5; G.timerLeft = 88;
    say('Kombo x4! Sisa 5', 60000);
  } else if (name === 'victory') {
    startLevel(5, false);
    G.scene.diffs.forEach((d) => { d.found = true; d.foundAt = now - 1200; });
    G.stars = [3, 3, 2, 3, 2, 3];
    G.totalFound = 51; G.bestCombo = 6; G.mistakes = 7;
    G.score = 9875; G.timerLeft = 64;
    G.screen = 'victory';
  } else {
    startLevel(0, false);
  }
  G.screen = name === 'victory' ? 'victory' : 'playing';
  draw();
  window.__shotReady = true;
}

// ---------- kait verifikasi untuk driver uji ----------

window.__plan = () => planSummary(seed);
window.__game = () => ({
  screen: G.screen,
  seed,
  level: G.levelIndex + 1,
  found: foundCount(),
  remaining: remaining(),
  total: G.scene ? G.scene.diffs.length : 0,
  score: G.score,
  mistakes: G.mistakes,
  stars: G.stars.slice(),
  demoDone: !!window.__demoDone,
});

// ---------- lingkar utama ----------

if (shotMode) {
  stageShot(shotMode);
} else {
  G.scene = buildScene(seed, 0);
  const frame = (t) => {
    const dt = Math.min(100, t - lastFrame);
    lastFrame = t;
    if (G.screen !== 'paused') {
      now += dt;
      update(dt);
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
