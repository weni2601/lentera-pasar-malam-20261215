// paint.js — pelukis prosedural adegan pasar malam.
// paintScene menggambar satu panel penuh (606x540) di titik asal konteks;
// pemanggil menggeser/memotong konteks ke posisi panel. variant 0 = panel
// kiri (asli), variant 1 = panel kanan (mutasi perbedaan diterapkan).
// Semua bentuk digambar dari primitif kanvas: tidak ada berkas gambar.

import { PANEL_W, PANEL_H, BRIGHT } from './levels.js';

const TAU = Math.PI * 2;

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function glow(ctx, x, y, r, color, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function mutOf(item, variant, part) {
  return variant === 1 ? item.muts[part] : undefined;
}

// ---------- latar ----------

function paintBackdrop(ctx, item, variant, level, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, level.sky[0]);
  sky.addColorStop(0.55, level.sky[1]);
  sky.addColorStop(1, level.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  for (const s of item.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time / 700 + s.tw);
    ctx.globalAlpha = tw;
    circle(ctx, s.x, s.y, s.r, '#fff7d6');
  }
  ctx.globalAlpha = 1;

  const moonMut = mutOf(item, variant, 'moon');
  const moonColor = moonMut ? moonMut.tint : '#fdf6d8';
  glow(ctx, item.moon.x, item.moon.y, 52, moonColor, 0.5);
  circle(ctx, item.moon.x, item.moon.y, item.moon.r, moonColor);
  circle(ctx, item.moon.x - 7, item.moon.y - 4, 4, 'rgba(180,160,110,.45)');
  circle(ctx, item.moon.x + 6, item.moon.y + 7, 3, 'rgba(180,160,110,.45)');
  circle(ctx, item.moon.x + 9, item.moon.y - 8, 2.4, 'rgba(180,160,110,.4)');

  // Siluet atap rumah di kejauhan + jendela menyala.
  ctx.fillStyle = '#170b30';
  for (const roof of item.roofs) {
    ctx.fillRect(roof.x, 252 - roof.h, roof.w, roof.h + 30);
    ctx.beginPath();
    ctx.moveTo(roof.x - 4, 252 - roof.h);
    ctx.lineTo(roof.x + roof.w / 2, 252 - roof.h - 18);
    ctx.lineTo(roof.x + roof.w + 4, 252 - roof.h);
    ctx.closePath();
    ctx.fill();
  }
  const winMut = mutOf(item, variant, 'window');
  for (const w of item.windows) {
    const dark = winMut && Math.abs(winMut.x - w.x) < 1 && Math.abs(winMut.y - w.y) < 1;
    ctx.fillStyle = w.lit && !dark ? '#ffd98a' : '#241243';
    ctx.fillRect(w.x, w.y, 10, 14);
  }

  // Tanah pasar: gradasi + garis paving samar.
  const ground = ctx.createLinearGradient(0, 430, 0, PANEL_H);
  ground.addColorStop(0, '#2c1747');
  ground.addColorStop(1, level.ground);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 430, PANEL_W, PANEL_H - 430);
  ctx.strokeStyle = 'rgba(255,220,170,.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 448 + i * 15);
    ctx.lineTo(PANEL_W, 448 + i * 15);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 56 + 10, 430);
    ctx.lineTo(i * 56 - 14, PANEL_H);
    ctx.stroke();
  }
}

// ---------- bianglala ----------

function paintFerris(ctx, item, variant, time) {
  const { cx, cy, r } = item;
  const rot = 0.31 + Math.sin(time / 9000) * 0.02;
  ctx.strokeStyle = 'rgba(20,10,40,.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - r * 0.55, cy + r + 66);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.55, cy + r + 66);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,214,165,.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, TAU);
  ctx.strokeStyle = 'rgba(255,214,165,.35)';
  ctx.stroke();

  const gondolaMut = mutOf(item, variant, 'gondola');
  for (let i = 0; i < 10; i++) {
    const a = rot + (i / 10) * TAU;
    const gx = cx + Math.cos(a) * r;
    const gy = cy + Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(255,214,165,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    circle(ctx, gx, gy, 3.4, '#ffe9a8');
    const color = gondolaMut && gondolaMut.index === i
      ? gondolaMut.color : item.gondolas[i].color;
    // Gondola menggantung tegak di bawah titik rim.
    ctx.strokeStyle = 'rgba(20,10,40,.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + 9);
    ctx.stroke();
    rrect(ctx, gx - 11, gy + 9, 22, 15, 4, color);
    rrect(ctx, gx - 11, gy + 9, 22, 5, 2, 'rgba(255,255,255,.35)');
    circle(ctx, gx, gy + 16, 2.6, '#fff3c4');
  }
  glow(ctx, cx, cy, 26, '#ffd166', 0.55);
  circle(ctx, cx, cy, 8, '#ffd166');
  circle(ctx, cx, cy, 4, '#fff3c4');
}

// ---------- lampu gantung & bendera ----------

function paintLights(ctx, item, variant) {
  const muts = variant === 1 ? Object.values(item.muts) : [];
  const off = muts.find((m) => m.type === 'lampu');
  const recolor = muts.find((m) => m.type === 'warna');
  ctx.strokeStyle = 'rgba(15,8,32,.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  item.bulbs.forEach((b, i) => {
    if (i === 0) ctx.moveTo(b.x - 14, b.y - 12);
    ctx.lineTo(b.x, b.y - 6);
  });
  const last = item.bulbs[item.bulbs.length - 1];
  ctx.lineTo(last.x + 14, last.y - 12);
  ctx.stroke();
  item.bulbs.forEach((b, i) => {
    ctx.strokeStyle = 'rgba(15,8,32,.9)';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 6);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    if (off && off.index === i) {
      circle(ctx, b.x, b.y + 5, 4.6, '#3a3350');
      circle(ctx, b.x - 1.4, b.y + 3.4, 1.3, 'rgba(255,255,255,.25)');
      return;
    }
    const color = recolor && recolor.index === i ? recolor.color : b.color;
    glow(ctx, b.x, b.y + 5, 15, color, 0.5);
    circle(ctx, b.x, b.y + 5, 4.8, color);
    circle(ctx, b.x - 1.5, b.y + 3.4, 1.5, 'rgba(255,255,255,.85)');
  });
}

function paintBunting(ctx, item, variant) {
  const recolor = mutOf(item, variant, 'flag');
  const gone = mutOf(item, variant, 'flagGone');
  ctx.strokeStyle = 'rgba(15,8,32,.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  item.flags.forEach((f, i) => {
    if (i === 0) ctx.moveTo(f.x - 16, f.y - 4);
    ctx.lineTo(f.x, f.y);
  });
  const last = item.flags[item.flags.length - 1];
  ctx.lineTo(last.x + 16, last.y - 4);
  ctx.stroke();
  item.flags.forEach((f, i) => {
    if (gone && gone.index === i) return;
    const color = recolor && recolor.index === i ? recolor.color : f.color;
    ctx.beginPath();
    ctx.moveTo(f.x - 10, f.y);
    ctx.lineTo(f.x + 10, f.y);
    ctx.lineTo(f.x, f.y + 17);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    ctx.stroke();
  });
}

// ---------- tenda warung ----------

function paintTent(ctx, item, variant, level) {
  const { cx, w, roofY, counterY } = item;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;

  // Badan tenda: dinding belakang hangat + tiang.
  const wall = ctx.createLinearGradient(0, roofY + 40, 0, counterY + 30);
  wall.addColorStop(0, '#4a2158');
  wall.addColorStop(1, '#33163f');
  ctx.fillStyle = wall;
  ctx.fillRect(x0 + 8, roofY + 38, w - 16, counterY - roofY - 8);
  glow(ctx, cx, roofY + 96, 92, '#ffb347', 0.28);

  // Barang gantung di bawah atap.
  const hangMut = mutOf(item, variant, 'hanging');
  item.hanging.forEach((color, i) => {
    if (hangMut && hangMut.index === i) return;
    const hx = cx - 48 + i * 32;
    ctx.strokeStyle = 'rgba(0,0,0,.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, roofY + 62);
    ctx.lineTo(hx, roofY + 84);
    ctx.stroke();
    ellipse(ctx, hx, roofY + 96, 9, 13, color);
    ellipse(ctx, hx - 3, roofY + 90, 3, 5, 'rgba(255,255,255,.4)');
  });

  // Meja pajang + toples berwarna.
  ctx.fillStyle = '#5b3418';
  ctx.fillRect(x0 + 4, counterY, w - 8, 12);
  ctx.fillStyle = '#3f2410';
  ctx.fillRect(x0 + 10, counterY + 12, w - 20, 34);
  const jarMut = mutOf(item, variant, 'jar');
  item.jars.forEach((color, i) => {
    const jx = cx - 56 + i * 28;
    const c = jarMut && jarMut.index === i ? jarMut.color : color;
    rrect(ctx, jx - 10, counterY - 26, 20, 26, 4, c);
    rrect(ctx, jx - 10, counterY - 26, 20, 7, 3, 'rgba(255,255,255,.45)');
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(jx - 10, counterY - 32, 20, 6);
  });

  // Peti kayu di samping meja.
  const crateMut = mutOf(item, variant, 'crate');
  const crateCount = crateMut ? item.crates - 1 : item.crates;
  for (let i = 0; i < crateCount; i++) {
    const cyTop = 446 - (i + 1) * 24;
    rrect(ctx, cx - 88, cyTop, 32, 24, 2, i % 2 ? '#8a5a2b' : '#9c6a35');
    ctx.strokeStyle = 'rgba(60,35,10,.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 88, cyTop, 32, 24);
    ctx.beginPath();
    ctx.moveTo(cx - 88, cyTop);
    ctx.lineTo(cx - 56, cyTop + 24);
    ctx.moveTo(cx - 56, cyTop);
    ctx.lineTo(cx - 88, cyTop + 24);
    ctx.stroke();
  }

  // Atap bergaris.
  const roofMut = mutOf(item, variant, 'roof');
  const colorA = roofMut ? roofMut.colorA : item.colorA;
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const sx = x0 - 8 + (i * (w + 16)) / stripes;
    const sw = (w + 16) / stripes;
    ctx.beginPath();
    ctx.moveTo(cx, roofY - 34);
    ctx.lineTo(sx, roofY + 16);
    ctx.lineTo(sx + sw, roofY + 16);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? item.colorB : colorA;
    ctx.fill();
  }
  // Tepi atap bergelombang (scallop).
  for (let i = 0; i < 9; i++) {
    const sx = x0 - 2 + i * ((w + 4) / 8);
    ctx.beginPath();
    ctx.arc(sx, roofY + 16, 11, 0, Math.PI);
    ctx.fillStyle = i % 2 ? colorA : item.colorB;
    ctx.fill();
  }
  circle(ctx, cx, roofY - 38, 6, level.accent);
  glow(ctx, cx, roofY - 38, 16, level.accent, 0.6);

  // Papan nama + lencana harga.
  const signMut = mutOf(item, variant, 'sign');
  const priceMut = mutOf(item, variant, 'price');
  rrect(ctx, cx - 72, roofY + 44, 104, 30, 6, '#fff3d6');
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx - 72, roofY + 44, 104, 30, 6);
  ctx.stroke();
  ctx.fillStyle = '#7a2e1d';
  const signName = signMut ? signMut.name : item.name;
  ctx.font = `bold ${signName.length > 7 ? 14.5 : 17}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(signName, cx - 20, roofY + 60);
  circle(ctx, cx + 52, roofY + 59, 21, '#e4572e');
  circle(ctx, cx + 52, roofY + 59, 17.5, '#fff3d6');
  ctx.fillStyle = '#c73e1d';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${priceMut ? priceMut.price : item.price}rb`, cx + 52, roofY + 60);

  // Lampion gantung di sudut kanan tenda.
  const lanternMut = mutOf(item, variant, 'lantern');
  const lx = cx + 74;
  const ly = roofY + 92;
  ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lx, roofY + 30);
  ctx.lineTo(lx, ly - 14);
  ctx.stroke();
  if (lanternMut) {
    ellipse(ctx, lx, ly, 11, 14, '#453a5e');
  } else {
    glow(ctx, lx, ly, 30, item.lantern, 0.65);
    ellipse(ctx, lx, ly, 11, 14, item.lantern);
    ctx.strokeStyle = 'rgba(120,40,20,.55)';
    ctx.lineWidth = 1.2;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, Math.max(2, 11 - Math.abs(off)), 14, 0, 0, TAU);
      ctx.stroke();
    }
    ellipse(ctx, lx - 3, ly - 5, 3, 5, 'rgba(255,255,255,.5)');
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(lx - 5, ly - 17, 10, 4);
  ctx.fillRect(lx - 5, ly + 13, 10, 4);
}

// ---------- benda-benda pasar ----------

function paintBalloons(ctx, item, variant) {
  const gone = mutOf(item, variant, 'balloon');
  const recolor = mutOf(item, variant, 'balloonColor');
  item.balls.forEach((b, i) => {
    if (gone && gone.index === i) return;
    const bx = item.x + b.dx;
    const by = item.y + b.dy;
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(item.x, item.y + 26);
    ctx.quadraticCurveTo(bx + 6, by + 34, bx, by + 15);
    ctx.stroke();
    const color = recolor && recolor.index === i ? recolor.color : b.color;
    ellipse(ctx, bx, by, 14, 17, color);
    ellipse(ctx, bx - 5, by - 6, 4, 6, 'rgba(255,255,255,.55)');
    ctx.beginPath();
    ctx.moveTo(bx - 3, by + 16);
    ctx.lineTo(bx + 3, by + 16);
    ctx.lineTo(bx, by + 21);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
  // Tangan/tongkat pemegang balon.
  ctx.strokeStyle = '#c68642';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(item.x, item.y + 26);
  ctx.lineTo(item.x, item.y + 52);
  ctx.stroke();
}

function paintKite(ctx, item, variant, time) {
  const recolor = mutOf(item, variant, 'kiteColor');
  const color = recolor ? recolor.color : item.color;
  const bob = Math.sin(time / 900 + item.x) * 3;
  const { x } = item;
  const y = item.y + bob;
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 22);
  ctx.quadraticCurveTo(x - 30, y + 70, x - 58, y + 118);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 24);
  ctx.lineTo(x + 19, y);
  ctx.lineTo(x, y + 26);
  ctx.lineTo(x - 19, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 24);
  ctx.lineTo(x + 19, y);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath();
  ctx.moveTo(x, y - 24);
  ctx.lineTo(x, y + 26);
  ctx.moveTo(x - 19, y);
  ctx.lineTo(x + 19, y);
  ctx.stroke();
  for (let i = 0; i < item.tail; i++) {
    const tx = x + Math.sin(i * 1.2 + time / 500) * 5;
    const ty = y + 32 + i * 13;
    ctx.beginPath();
    ctx.moveTo(tx - 6, ty);
    ctx.lineTo(tx + 6, ty);
    ctx.lineTo(tx, ty + 7);
    ctx.closePath();
    ctx.fillStyle = BRIGHT[i % BRIGHT.length];
    ctx.fill();
  }
}

function paintTree(ctx, item, variant) {
  const { x, y } = item;
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x - 3, y - 84);
  ctx.lineTo(x + 4, y - 84);
  ctx.lineTo(x + 8, y);
  ctx.closePath();
  ctx.fill();
  const blobs = [[0, -118, 40], [-30, -96, 30], [30, -98, 32], [-8, -142, 30], [22, -130, 26]];
  for (const [dx, dy, r] of blobs) circle(ctx, x + dx, y + dy, r, '#14532d');
  for (const [dx, dy, r] of blobs) circle(ctx, x + dx - 6, y + dy - 8, r * 0.55, '#1d6a3c');
  const fruitMut = mutOf(item, variant, 'fruit');
  for (let i = 0; i < item.fruit; i++) {
    if (fruitMut && fruitMut.index === i) continue;
    const a = i * 2.4;
    const fx = x + Math.cos(a) * 30 - 6;
    const fy = y - 118 + Math.sin(a) * 26;
    circle(ctx, fx, fy, 4.6, '#ffb703');
    circle(ctx, fx - 1.4, fy - 1.4, 1.4, 'rgba(255,255,255,.7)');
  }
}

function paintLampPost(ctx, item, variant) {
  const { x, y } = item;
  const off = mutOf(item, variant, 'lamp');
  ctx.strokeStyle = '#241243';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 138);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + 12, y);
  ctx.stroke();
  if (off) {
    circle(ctx, x, y - 152, 11, '#453a5e');
  } else {
    glow(ctx, x, y - 152, 44, item.color, 0.7);
    circle(ctx, x, y - 152, 11, item.color);
    circle(ctx, x - 3, y - 156, 3.4, 'rgba(255,255,255,.9)');
  }
  ctx.fillStyle = '#241243';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 158);
  ctx.lineTo(x + 14, y - 158);
  ctx.lineTo(x, y - 172);
  ctx.closePath();
  ctx.fill();
}

function paintLanternPole(ctx, item) {
  const { x, y } = item;
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 128);
  ctx.lineTo(x + 26, y - 128);
  ctx.stroke();
  glow(ctx, x + 26, y - 104, 34, item.color, 0.65);
  ellipse(ctx, x + 26, y - 104, 13, 17, item.color);
  ellipse(ctx, x + 22, y - 110, 3.6, 6, 'rgba(255,255,255,.55)');
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x + 20, y - 124, 12, 4);
  ctx.fillRect(x + 20, y - 88, 12, 4);
}

function paintCart(ctx, item, variant) {
  const { x, y } = item;
  const shadowMut = mutOf(item, variant, 'cartShadow');
  ellipse(ctx, x + (shadowMut ? -34 : 30), y + 30, 58, 10, 'rgba(0,0,0,.4)');
  // Payung gerobak.
  const umbMut = mutOf(item, variant, 'umbrella');
  const umb = umbMut ? umbMut.color : item.umbrella;
  ctx.strokeStyle = '#5b3418';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y - 92);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i / 6) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y - 92);
    ctx.lineTo(x + Math.cos(a0) * 62, y - 92 + Math.sin(a0) * 30);
    ctx.lineTo(x + Math.cos(a1) * 62, y - 92 + Math.sin(a1) * 30);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#fff3d6' : umb;
    ctx.fill();
  }
  circle(ctx, x, y - 96, 4, umb);
  // Badan gerobak + panci.
  rrect(ctx, x - 52, y - 34, 104, 44, 5, item.color);
  rrect(ctx, x - 52, y - 34, 104, 12, 5, 'rgba(255,255,255,.3)');
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.fillRect(x - 52, y - 6, 104, 4);
  const potMut = mutOf(item, variant, 'pot');
  const pots = potMut ? item.pots - 1 : item.pots;
  for (let i = 0; i < pots; i++) {
    const px = x - 30 + i * 32;
    rrect(ctx, px - 13, y - 52, 26, 19, 4, '#c0c6ce');
    ellipse(ctx, px, y - 52, 13, 4.4, '#e8ecf1');
    circle(ctx, px, y - 57, 3, '#6c757d');
  }
  // Roda + kaki + gagang dorong.
  circle(ctx, x - 34, y + 18, 13, '#241243');
  circle(ctx, x - 34, y + 18, 5, '#adb5bd');
  circle(ctx, x + 36, y + 18, 13, '#241243');
  circle(ctx, x + 36, y + 18, 5, '#adb5bd');
  ctx.strokeStyle = '#5b3418';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 20);
  ctx.lineTo(x + 78, y - 34);
  ctx.stroke();
  // Lampu kecil di gagang.
  glow(ctx, x + 78, y - 40, 18, '#ffd166', 0.6);
  circle(ctx, x + 78, y - 40, 5, '#ffd166');
}

function paintCat(ctx, item, variant) {
  const recolor = mutOf(item, variant, 'catColor');
  const color = recolor ? recolor.color : item.color;
  const { x, y } = item;
  ellipse(ctx, x + 4, y + 6, 22, 5, 'rgba(0,0,0,.35)');
  ellipse(ctx, x, y - 6, 17, 11, color);                 // badan duduk
  circle(ctx, x - 13, y - 18, 9.5, color);               // kepala
  for (const s of [-1, 1]) {                              // telinga
    ctx.beginPath();
    ctx.moveTo(x - 13 + s * 7, y - 24);
    ctx.lineTo(x - 13 + s * 9, y - 33);
    ctx.lineTo(x - 13 + s * 2, y - 27);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  circle(ctx, x - 16, y - 19, 1.6, '#1d1030');           // mata
  circle(ctx, x - 10, y - 19, 1.6, '#1d1030');
  ctx.strokeStyle = color;                                // ekor melengkung
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 15, y - 4);
  ctx.quadraticCurveTo(x + 30, y - 8, x + 27, y - 24);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ellipse(ctx, x - 8, y + 3, 7, 3.4, color);             // kaki depan
}

function paintPuddle(ctx, item, variant, level) {
  const mut = mutOf(item, variant, 'puddle');
  ellipse(ctx, item.x, item.y, item.w / 2, 11, 'rgba(90,140,220,.28)');
  ellipse(ctx, item.x, item.y - 2, item.w / 2 - 8, 7.5, 'rgba(140,190,255,.22)');
  // Pantulan lampu: garis-garis warna; mutasi menggeser & menukar warnanya.
  const colors = mut
    ? ['#06d6a0', '#ef476f', '#ffd166', '#4cc9f0']
    : ['#ffd166', '#ff8fab', '#4cc9f0', '#06d6a0'];
  colors.forEach((c, i) => {
    const px = item.x - 30 + i * 20 + (mut ? 9 : 0);
    ctx.globalAlpha = 0.75;
    rrect(ctx, px, item.y - 4 + (i % 2) * 3, 12, 3, 1.5, c);
    rrect(ctx, px + 3, item.y + 2 + (i % 2) * 2, 7, 2.4, 1.2, c);
    ctx.globalAlpha = 1;
  });
  void level;
}

function paintSpeakers(ctx, item, variant) {
  const { x, y } = item;
  const mut = mutOf(item, variant, 'speaker');
  const ring = mut ? mut.color : '#e4572e';
  const boxes = item.big ? 3 : 2;
  for (let i = 0; i < boxes; i++) {
    const by = y - (i + 1) * 46;
    rrect(ctx, x - 27, by, 54, 46, 4, '#1d1030');
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 27, by, 54, 46, 4);
    ctx.stroke();
    circle(ctx, x, by + 27, 15, '#2c1a4d');
    ctx.beginPath();
    ctx.arc(x, by + 27, 15, 0, TAU);
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    circle(ctx, x, by + 27, 6, '#453a5e');
    circle(ctx, x, by + 9, 5, '#2c1a4d');
    ctx.beginPath();
    ctx.arc(x, by + 9, 5, 0, TAU);
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function paintDrum(ctx, item, variant) {
  const shift = mutOf(item, variant, 'drumShift');
  const recolor = mutOf(item, variant, 'drumColor');
  const x = item.x + (shift ? shift.dx : 0);
  const { y } = item;
  const color = recolor ? recolor.color : item.color;
  ellipse(ctx, x + 6, y + 8, 26, 6, 'rgba(0,0,0,.35)');
  rrect(ctx, x - 21, y - 34, 42, 40, 5, color);
  ellipse(ctx, x, y - 34, 21, 6.5, '#fff3d6');
  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 9, y - 30);
    ctx.lineTo(x + i * 9 + (i % 2 ? 4 : -4), y + 4);
    ctx.stroke();
  }
  // Stik drum menyilang di atasnya.
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 52);
  ctx.lineTo(x - 2, y - 38);
  ctx.moveTo(x + 24, y - 52);
  ctx.lineTo(x + 3, y - 38);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// ---------- pengunjung ----------

function paintPerson(ctx, item, variant, time) {
  const shift = mutOf(item, variant, 'personShift');
  const x = item.x + (shift ? shift.dx : 0);
  const { y, scale: s } = item;
  const bob = Math.sin(time / 620 + item.x * 0.7) * 1.6;
  const shadowMut = mutOf(item, variant, 'personShadow');
  ellipse(ctx, x + (shadowMut ? -18 : 16), y + 9, 20 * s, 5, 'rgba(0,0,0,.4)');

  const shirtMut = mutOf(item, variant, 'shirt');
  const shirt = shirtMut ? shirtMut.color : item.shirt;
  const dir = item.flip ? -1 : 1;

  // Kaki / celana.
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 6.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * s + bob);
  ctx.lineTo(x - 7 * s, y + 6);
  ctx.moveTo(x, y - 26 * s + bob);
  ctx.lineTo(x + 8 * s, y + 6);
  ctx.stroke();
  // Sepatu.
  ellipse(ctx, x - 8 * s, y + 7, 5.4 * s, 2.8 * s, '#f8f9fa');
  ellipse(ctx, x + 9 * s, y + 7, 5.4 * s, 2.8 * s, '#f8f9fa');
  // Badan.
  rrect(ctx, x - 11 * s, y - 52 * s + bob, 22 * s, 29 * s, 8 * s, shirt);
  rrect(ctx, x - 11 * s, y - 52 * s + bob, 22 * s, 9 * s, 4 * s, 'rgba(255,255,255,.28)');
  // Lengan.
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 5.6 * s;
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 46 * s + bob);
  ctx.lineTo(x - 16 * s, y - 26 * s + bob);
  ctx.moveTo(x + 10 * s, y - 46 * s + bob);
  ctx.lineTo(x + (10 + dir * 7) * s, y - 30 * s + bob);
  ctx.stroke();
  ctx.strokeStyle = item.skin;
  ctx.lineWidth = 4.6 * s;
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y - 26 * s + bob);
  ctx.lineTo(x - 17 * s, y - 20 * s + bob);
  ctx.moveTo(x + (10 + dir * 7) * s, y - 30 * s + bob);
  ctx.lineTo(x + (10 + dir * 9) * s, y - 24 * s + bob);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Tas belanja.
  const bagMut = mutOf(item, variant, 'bag');
  if (item.bag) {
    const bagColor = bagMut ? bagMut.color : item.bag;
    rrect(ctx, x + 12 * s, y - 26 * s + bob, 13 * s, 16 * s, 2.4, bagColor);
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x + 18.5 * s, y - 26 * s + bob, 4.6 * s, Math.PI, TAU);
    ctx.stroke();
  }
  // Kepala + rambut/topi.
  circle(ctx, x, y - 62 * s + bob, 10 * s, item.skin);
  const hatMut = mutOf(item, variant, 'hat');
  if (item.hat && !hatMut) {
    ctx.beginPath();
    ctx.arc(x, y - 64 * s + bob, 10.4 * s, Math.PI, TAU);
    ctx.fillStyle = item.hat;
    ctx.fill();
    ellipse(ctx, x + dir * 8 * s, y - 64 * s + bob, 9 * s, 2.8 * s, item.hat);
  } else {
    ctx.beginPath();
    ctx.arc(x, y - 64 * s + bob, 10 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fillStyle = '#241a12';
    ctx.fill();
  }
  circle(ctx, x + dir * 3.6 * s, y - 61 * s + bob, 1.3 * s, '#1d1030');
}

// ---------- perakit panel ----------

const PAINTERS = {
  backdrop: (ctx, item, v, level, time) => paintBackdrop(ctx, item, v, level, time),
  ferris: (ctx, item, v, level, time) => paintFerris(ctx, item, v, time),
  lights: (ctx, item, v) => paintLights(ctx, item, v),
  bunting: (ctx, item, v) => paintBunting(ctx, item, v),
  tent: (ctx, item, v, level) => paintTent(ctx, item, v, level),
  balloons: (ctx, item, v) => paintBalloons(ctx, item, v),
  kite: (ctx, item, v, level, time) => paintKite(ctx, item, v, time),
  tree: (ctx, item, v) => paintTree(ctx, item, v),
  lampPost: (ctx, item, v) => paintLampPost(ctx, item, v),
  lanternPole: (ctx, item) => paintLanternPole(ctx, item),
  cart: (ctx, item, v) => paintCart(ctx, item, v),
  cat: (ctx, item, v) => paintCat(ctx, item, v),
  puddle: (ctx, item, v, level) => paintPuddle(ctx, item, v, level),
  speakers: (ctx, item, v) => paintSpeakers(ctx, item, v),
  drum: (ctx, item, v) => paintDrum(ctx, item, v),
  person: (ctx, item, v, level, time) => paintPerson(ctx, item, v, time),
};

const WHOLE_GONE = ['kiteGone', 'catGone', 'personGone'];

export function paintScene(ctx, scene, variant, time) {
  for (const item of scene.items) {
    if (item.addable && !(variant === 1 && item.muts.added)) continue;
    if (variant === 1 && WHOLE_GONE.some((p) => item.muts[p])) continue;
    PAINTERS[item.kind](ctx, item, variant, scene.level, time);
  }
  // Vignette lembut supaya panel terasa seperti foto malam.
  const v = ctx.createRadialGradient(
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42,
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,2,20,.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
