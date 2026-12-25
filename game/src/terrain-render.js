// Drawing the valley: ground and sea, fields, the ring road, buildings
// with lit windows, trees and rocks, and each landmark in its own shape.
// Everything is canvas paths — no images — culled to the camera view.

import { WORLD, DISTRICTS, ROADS, LANDMARKS } from './world-data.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function drawGround(ctx, view, time) {
  // base meadow
  ctx.fillStyle = '#79a855';
  ctx.fillRect(view.x - 40, view.y - 40, view.w + 80, view.h + 80);
  // district washes
  for (const d of DISTRICTS) {
    ellipse(ctx, d.x, d.y, d.rx, d.ry, d.ground);
    ellipse(ctx, d.x - d.rx * 0.18, d.y - d.ry * 0.16, d.rx * 0.72, d.ry * 0.7, d.tint);
  }
  drawFields(ctx);
  drawSea(ctx, time);
  drawRiver(ctx, time);
  drawSpeckles(ctx, view);
}

function drawFields(ctx) {
  const fields = [
    [1420, 2050, 300, 170, '#c9a94e'], [1760, 2280, 340, 150, '#7fae4c'],
    [2100, 2020, 280, 180, '#d9b95c'], [1500, 2320, 260, 130, '#8fbc62'],
    [2150, 2280, 300, 140, '#b5c95e'], [1180, 2200, 240, 150, '#cbb45e'],
  ];
  for (const [x, y, w, h, color] of fields) {
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 18, color);
    ctx.strokeStyle = 'rgba(90,70,30,0.25)';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 12, y + i * (h / 8));
      ctx.lineTo(x + w / 2 - 12, y + i * (h / 8));
      ctx.stroke();
    }
  }
  // dune ridges
  ctx.strokeStyle = 'rgba(180,130,60,0.45)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    const y = 1620 + i * 105;
    ctx.beginPath();
    for (let x = 2520; x <= 3480; x += 60) {
      const yy = y + Math.sin(x / 190 + i * 1.7) * 26;
      if (x === 2520) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // snowy peaks backdrop
  for (const [x, y, s] of [[2620, 300, 1.2], [2980, 220, 1.5], [3320, 330, 1.1], [2380, 420, 0.9]]) {
    ctx.fillStyle = '#93a9bd';
    ctx.beginPath();
    ctx.moveTo(x - 190 * s, y + 130 * s);
    ctx.lineTo(x, y - 170 * s);
    ctx.lineTo(x + 190 * s, y + 130 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f8fb';
    ctx.beginPath();
    ctx.moveTo(x - 62 * s, y - 72 * s);
    ctx.lineTo(x, y - 170 * s);
    ctx.lineTo(x + 62 * s, y - 72 * s);
    ctx.lineTo(x + 26 * s, y - 92 * s);
    ctx.lineTo(x, y - 62 * s);
    ctx.lineTo(x - 30 * s, y - 96 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSea(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 520, 0);
  grad.addColorStop(0, '#1d5f7a');
  grad.addColorStop(0.75, '#2e86a3');
  grad.addColorStop(1, '#57b3c4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-60, -60);
  ctx.lineTo(430, -60);
  for (let y = -60; y <= WORLD.h + 60; y += 90) {
    ctx.lineTo(430 + Math.sin(y / 210) * 46, y);
  }
  ctx.lineTo(-60, WORLD.h + 60);
  ctx.closePath();
  ctx.fill();
  // foam edge + drifting sparkle
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let y = -60; y <= WORLD.h + 60; y += 60) {
    const x = 436 + Math.sin(y / 210) * 46 + Math.sin(time * 1.4 + y / 90) * 5;
    if (y === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = 60 + ((i * 137) % 330), y = (i * 331 + Math.sin(time + i) * 8) % WORLD.h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 7, x + 46, y);
    ctx.stroke();
  }
  // a little sailboat
  const bx = 240 + Math.sin(time * 0.22) * 40, by = 1560 + Math.cos(time * 0.17) * 60;
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(bx - 34, by); ctx.lineTo(bx + 34, by); ctx.lineTo(bx + 20, by + 16); ctx.lineTo(bx - 20, by + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(bx, by - 58); ctx.lineTo(bx, by - 4); ctx.lineTo(bx + 30, by - 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(bx - 3, by - 48); ctx.lineTo(bx - 3, by - 4); ctx.lineTo(bx - 24, by - 4);
  ctx.closePath(); ctx.fill();
}

function drawRiver(ctx, time) {
  ctx.strokeStyle = '#4fa8bf';
  ctx.lineCap = 'round';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.moveTo(2380, 860);
  ctx.quadraticCurveTo(2050, 1180, 1620, 1420);
  ctx.quadraticCurveTo(1280, 1620, 1080, 1860);
  ctx.quadraticCurveTo(900, 2080, 470, 2180);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 34]);
  ctx.lineDashOffset = -time * 46;
  ctx.beginPath();
  ctx.moveTo(2380, 860);
  ctx.quadraticCurveTo(2050, 1180, 1620, 1420);
  ctx.quadraticCurveTo(1280, 1620, 1080, 1860);
  ctx.quadraticCurveTo(900, 2080, 470, 2180);
  ctx.stroke();
  ctx.setLineDash([]);
  // Mirrormere lake
  ellipse(ctx, 2380, 900, 190, 96, '#57b3c4');
  ellipse(ctx, 2340, 878, 120, 52, '#7cc7d6');
}

function drawSpeckles(ctx, view) {
  // deterministic grass/ground texture on a hash grid
  const cell = 74;
  const x0 = Math.floor(view.x / cell), x1 = Math.floor((view.x + view.w) / cell);
  const y0 = Math.floor(view.y / cell), y1 = Math.floor((view.y + view.h) / cell);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gy = y0; gy <= y1; gy++) {
      let h = (gx * 374761393 + gy * 668265263) >>> 0;
      h = ((h ^ (h >> 13)) * 1274126177) >>> 0;
      const r = ((h ^ (h >> 16)) >>> 0) / 4294967296;
      const x = gx * cell + r * cell, y = gy * cell + ((r * 7919) % 1) * cell;
      if (x < 450) continue;
      ctx.fillStyle = r > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(30,60,25,0.09)';
      ctx.beginPath();
      ctx.ellipse(x, y, 16 + r * 22, 7 + r * 9, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawRoads(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    for (const [width, color] of [[58, '#a98a5f'], [48, '#c8ab7c'], [40, '#d9c093']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
    // cobble dashes down the middle
    ctx.strokeStyle = 'rgba(120,92,55,0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 22]);
    ctx.beginPath();
    road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // plaza
  ellipse(ctx, 1750, 1400, 215, 150, '#d9c093');
  ellipse(ctx, 1750, 1400, 178, 122, '#e4cfa4');
  ctx.strokeStyle = 'rgba(120,92,55,0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(1750, 1400, 140, 94, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(1750, 1400, 96, 62, 0, 0, Math.PI * 2); ctx.stroke();
  // harbor docks
  ctx.fillStyle = '#8a6a44';
  for (const [x, y] of [[520, 1960], [520, 2100], [520, 2240]]) {
    ctx.fillRect(x - 130, y - 16, 220, 32);
    ctx.fillStyle = '#75572f';
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 130 + i * 38, y - 16, 4, 32);
    ctx.fillStyle = '#8a6a44';
  }
}

export function drawRoute(ctx, route, time) {
  if (!route || route.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,190,60,0.35)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = '#ffbe3c';
  ctx.lineWidth = 6;
  ctx.setLineDash([20, 16]);
  ctx.lineDashOffset = -time * 60;
  ctx.beginPath();
  route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(25,40,25,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.22, y + ry * 0.4, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBuilding(ctx, b, night) {
  shadow(ctx, b.x, b.y + b.h / 2, b.w * 0.62, b.h * 0.34);
  const x = b.x - b.w / 2, y = b.y - b.h / 2;
  roundRect(ctx, x, y, b.w, b.h, 6, b.wall);
  // roof: two slabs meeting at a ridge
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + b.h * 0.42);
  ctx.lineTo(b.x, y - b.h * 0.34);
  ctx.lineTo(x + b.w + 8, y + b.h * 0.42);
  ctx.lineTo(x + b.w - 6, y + b.h * 0.52);
  ctx.lineTo(b.x, y - b.h * 0.16);
  ctx.lineTo(x + 6, y + b.h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x, y - b.h * 0.34);
  ctx.lineTo(b.x, y - b.h * 0.16);
  ctx.stroke();
  // chimney
  ctx.fillStyle = '#9a8a7a';
  ctx.fillRect(b.x + b.w * 0.24, y - b.h * 0.3, 12, 22);
  // door + windows (lit at night)
  roundRect(ctx, b.x - 11, y + b.h - 34, 22, 34, 8, '#6b4a2e');
  const win = night > 0.35 ? '#ffd97a' : '#bfe0ea';
  for (const dx of [-b.w * 0.3, b.w * 0.3]) {
    roundRect(ctx, b.x + dx - 10, y + b.h * 0.58, 20, 18, 3, win);
    ctx.strokeStyle = 'rgba(90,70,50,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + dx - 10, y + b.h * 0.58, 20, 18);
  }
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.3 + t.seed * 20) * 2;
  shadow(ctx, t.x, t.y + 16 * t.s, 30 * t.s, 11 * t.s);
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(t.x - 4 * t.s, t.y - 6 * t.s, 8 * t.s, 24 * t.s);
  if (t.pine) {
    const greens = t.snowy ? ['#3d6b57', '#4a7d66', '#e9f2f5'] : ['#2f6b3e', '#3a7d4a', '#478c55'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = t.y - (58 + i * 26) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w + sway * (i + 1) * 0.4, top + 40 * t.s);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, top);
      ctx.lineTo(t.x + w + sway * (i + 1) * 0.4, top + 40 * t.s);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const blobs = [[0, -44, 34], [-26, -26, 24], [26, -26, 24], [0, -20, 28]];
    const greens = ['#4c8a45', '#5b9a4f', '#6cab5a', '#578f4b'];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, Math.PI * 2);
      ctx.fill();
    });
    if (t.seed > 0.72) { // fruit dots
      ctx.fillStyle = '#e2574c';
      for (let i = 0; i < 6; i++) {
        const a = t.seed * 40 + i * 1.15;
        ctx.beginPath();
        ctx.arc(t.x + Math.cos(a) * 26 * t.s + sway, t.y - 32 * t.s + Math.sin(a) * 18 * t.s, 3.4 * t.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x, r.y + 8 * r.s, 26 * r.s, 9 * r.s);
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath();
  ctx.moveTo(r.x - 28 * r.s, r.y + 12 * r.s);
  ctx.lineTo(r.x - 14 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 8 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 28 * r.s, r.y + 4 * r.s);
  ctx.lineTo(r.x + 18 * r.s, r.y + 14 * r.s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7b4c2';
  ctx.beginPath();
  ctx.moveTo(r.x - 14 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 8 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 10 * r.s, r.y - 2 * r.s);
  ctx.lineTo(r.x - 8 * r.s, r.y);
  ctx.closePath();
  ctx.fill();
}

export function drawCrystal(ctx, c, time) {
  shadow(ctx, c.x, c.y + 10 * c.s, 24 * c.s, 8 * c.s);
  const glow = 0.55 + Math.sin(time * 2 + c.seed * 30) * 0.2;
  for (const [dx, h, w, tilt] of [[-14, 44, 13, -0.24], [0, 68, 17, 0], [15, 38, 12, 0.28]]) {
    ctx.save();
    ctx.translate(c.x + dx * c.s, c.y + 12 * c.s);
    ctx.rotate(tilt);
    ctx.fillStyle = `rgba(140,220,240,${glow})`;
    ctx.beginPath();
    ctx.moveTo(-w * c.s, 0);
    ctx.lineTo(0, -h * c.s);
    ctx.lineTo(w * c.s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(-w * c.s, 0);
    ctx.lineTo(0, -h * c.s);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawCactus(ctx, c) {
  shadow(ctx, c.x, c.y + 14 * c.s, 20 * c.s, 7 * c.s);
  ctx.fillStyle = '#4a8a5a';
  roundRect(ctx, c.x - 8 * c.s, c.y - 46 * c.s, 16 * c.s, 58 * c.s, 8 * c.s, '#4a8a5a');
  roundRect(ctx, c.x - 24 * c.s, c.y - 32 * c.s, 10 * c.s, 26 * c.s, 5 * c.s, '#4a8a5a');
  roundRect(ctx, c.x + 14 * c.s, c.y - 40 * c.s, 10 * c.s, 30 * c.s, 5 * c.s, '#4a8a5a');
  ctx.fillStyle = '#e88bb0';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 50 * c.s, 6 * c.s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFlowers(ctx, f) {
  const colors = ['#f2c14e', '#e88bb0', '#fdf6e3', '#b5533c', '#7d5ba6'];
  for (let i = 0; i < 7; i++) {
    const a = f.seed * 50 + i * 0.9;
    const x = f.x + Math.cos(a) * 20, y = f.y + Math.sin(a) * 12;
    ctx.fillStyle = colors[(i + Math.floor(f.seed * 10)) % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLanternPost(ctx, l, night, time) {
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y);
  ctx.lineTo(l.x, l.y - 44);
  ctx.stroke();
  const flicker = 0.85 + Math.sin(time * 9 + l.x) * 0.15;
  if (night > 0.15) {
    const grad = ctx.createRadialGradient(l.x, l.y - 50, 2, l.x, l.y - 50, 64);
    grad.addColorStop(0, `rgba(255,205,110,${0.5 * night * flicker})`);
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(l.x, l.y - 50, 64, 0, Math.PI * 2);
    ctx.fill();
  }
  roundRect(ctx, l.x - 8, l.y - 60, 16, 20, 4, night > 0.2 ? '#ffd97a' : '#e8dcc0');
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath();
  ctx.moveTo(l.x - 11, l.y - 60);
  ctx.lineTo(l.x, l.y - 70);
  ctx.lineTo(l.x + 11, l.y - 60);
  ctx.closePath();
  ctx.fill();
}

// ---- landmarks, one drawing each ----

function drawClocktower(ctx, l, time, night) {
  shadow(ctx, l.x, l.y + 60, 66, 22);
  roundRect(ctx, l.x - 42, l.y - 120, 84, 180, 8, '#e8dcc0');
  roundRect(ctx, l.x - 42, l.y - 120, 84, 26, 8, '#c9b183');
  ctx.fillStyle = '#7d5ba6';
  ctx.beginPath();
  ctx.moveTo(l.x - 56, l.y - 118);
  ctx.lineTo(l.x, l.y - 196);
  ctx.lineTo(l.x + 56, l.y - 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(l.x, l.y - 200, 8, 0, Math.PI * 2); ctx.fill();
  // clock face, hands follow valley time
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.arc(l.x, l.y - 72, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(l.x, l.y - 72, 30, 0, Math.PI * 2); ctx.stroke();
  const hourA = (time * Math.PI * 2) - Math.PI / 2;
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(l.x, l.y - 72);
  ctx.lineTo(l.x + Math.cos(hourA) * 17, l.y - 72 + Math.sin(hourA) * 17); ctx.stroke();
  ctx.lineWidth = 3;
  const minA = hourA * 12;
  ctx.beginPath(); ctx.moveTo(l.x, l.y - 72);
  ctx.lineTo(l.x + Math.cos(minA) * 24, l.y - 72 + Math.sin(minA) * 24); ctx.stroke();
  roundRect(ctx, l.x - 15, l.y + 8, 30, 52, 12, '#6b4a2e');
  roundRect(ctx, l.x - 10, l.y - 26, 20, 26, 8, night > 0.3 ? '#ffd97a' : '#bfe0ea');
}

function drawLighthouse(ctx, l, time, night, lit) {
  shadow(ctx, l.x, l.y + 66, 60, 20);
  // striped tower
  for (let i = 0; i < 5; i++) {
    const y0 = l.y + 60 - i * 44, w0 = 46 - i * 4, w1 = 46 - (i + 1) * 4;
    ctx.fillStyle = i % 2 ? '#fdf6e3' : '#c94f42';
    ctx.beginPath();
    ctx.moveTo(l.x - w0, y0); ctx.lineTo(l.x - w1, y0 - 44);
    ctx.lineTo(l.x + w1, y0 - 44); ctx.lineTo(l.x + w0, y0);
    ctx.closePath(); ctx.fill();
  }
  roundRect(ctx, l.x - 34, l.y - 178, 68, 18, 6, '#4a3b2c');
  roundRect(ctx, l.x - 20, l.y - 212, 40, 36, 6, lit || night > 0.3 ? '#ffd97a' : '#bfe0ea');
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.moveTo(l.x - 28, l.y - 210); ctx.lineTo(l.x, l.y - 244); ctx.lineTo(l.x + 28, l.y - 210);
  ctx.closePath(); ctx.fill();
  roundRect(ctx, l.x - 13, l.y + 22, 26, 40, 10, '#6b4a2e');
  if (lit || night > 0.35) {
    const a = time * 0.7;
    for (const dir of [a, a + Math.PI]) {
      const grad = ctx.createRadialGradient(l.x, l.y - 194, 6, l.x + Math.cos(dir) * 420, l.y - 194 + Math.sin(dir) * 130, 430);
      grad.addColorStop(0, 'rgba(255,230,160,0.5)');
      grad.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y - 194);
      ctx.lineTo(l.x + Math.cos(dir - 0.09) * 440, l.y - 194 + Math.sin(dir - 0.09) * 150);
      ctx.lineTo(l.x + Math.cos(dir + 0.09) * 440, l.y - 194 + Math.sin(dir + 0.09) * 150);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawWindmill(ctx, l, time) {
  shadow(ctx, l.x, l.y + 58, 58, 19);
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.moveTo(l.x - 44, l.y + 60); ctx.lineTo(l.x - 26, l.y - 92);
  ctx.lineTo(l.x + 26, l.y - 92); ctx.lineTo(l.x + 44, l.y + 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(l.x - 34, l.y - 90); ctx.lineTo(l.x, l.y - 132); ctx.lineTo(l.x + 34, l.y - 90);
  ctx.closePath(); ctx.fill();
  roundRect(ctx, l.x - 13, l.y + 16, 26, 44, 10, '#6b4a2e');
  const hubY = l.y - 104;
  for (let i = 0; i < 4; i++) {
    const a = time * 0.9 + i * Math.PI / 2;
    ctx.save();
    ctx.translate(l.x, hubY);
    ctx.rotate(a);
    ctx.fillStyle = '#fdf6e3';
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(14, -96); ctx.lineTo(34, -92); ctx.lineTo(10, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#6b4a2e';
  ctx.beginPath(); ctx.arc(l.x, hubY, 10, 0, Math.PI * 2); ctx.fill();
}

function drawMarket(ctx, l, time, night) {
  const stalls = [[-110, -30, '#c94f42'], [0, -56, '#3f7d6b'], [110, -30, '#7d5ba6'], [-60, 44, '#c96f2e'], [60, 44, '#46598c']];
  for (const [dx, dy, color] of stalls) {
    const x = l.x + dx, y = l.y + dy;
    shadow(ctx, x, y + 34, 52, 15);
    roundRect(ctx, x - 46, y - 6, 92, 42, 6, '#a97c50');
    // striped awning
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fdf6e3' : color;
      ctx.beginPath();
      ctx.moveTo(x - 54 + i * 18, y - 8);
      ctx.lineTo(x - 44 + i * 18, y - 42);
      ctx.lineTo(x - 26 + i * 18, y - 42);
      ctx.lineTo(x - 36 + i * 18, y - 8);
      ctx.closePath(); ctx.fill();
    }
    // produce
    const goods = ['#e2574c', '#f2c14e', '#6cab5a', '#e88bb0'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = goods[i % goods.length];
      ctx.beginPath();
      ctx.arc(x - 34 + (i % 4) * 22, y + 12 + Math.floor(i / 4) * 14, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // bunting
  ctx.strokeStyle = 'rgba(74,59,44,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(l.x - 150, l.y - 84);
  ctx.quadraticCurveTo(l.x, l.y - 40, l.x + 150, l.y - 84);
  ctx.stroke();
  const flags = ['#c94f42', '#f2c14e', '#3f7d6b', '#7d5ba6', '#e88bb0'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = l.x - 150 + t * 300;
    const y = l.y - 84 + Math.sin(t * Math.PI) * 34 + Math.sin(time * 3 + i) * 2;
    ctx.fillStyle = flags[i % flags.length];
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 16);
    ctx.closePath(); ctx.fill();
  }
}

function drawFountain(ctx, l, time) {
  ellipse(ctx, l.x, l.y + 8, 86, 46, '#9db3c4');
  ellipse(ctx, l.x, l.y, 78, 40, '#57b3c4');
  ellipse(ctx, l.x, l.y - 4, 58, 28, '#7cc7d6');
  ctx.fillStyle = '#c9d6e2';
  ctx.fillRect(l.x - 8, l.y - 52, 16, 52);
  ellipse(ctx, l.x, l.y - 52, 30, 13, '#9db3c4');
  ellipse(ctx, l.x, l.y - 55, 24, 9, '#7cc7d6');
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 72);
    ctx.quadraticCurveTo(l.x + dir * 34, l.y - 66, l.x + dir * 48, l.y - 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(l.x, l.y - 78 + Math.sin(time * 2.4) * 3, 7, 0, Math.PI * 2); ctx.fill();
}

function drawCrane(ctx, l, time) {
  shadow(ctx, l.x, l.y + 44, 70, 18);
  ctx.strokeStyle = '#7a5a38';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(l.x - 40, l.y + 44); ctx.lineTo(l.x - 40, l.y - 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(l.x - 40, l.y - 128); ctx.lineTo(l.x + 118, l.y - 104); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(l.x - 40, l.y - 60); ctx.lineTo(l.x + 40, l.y - 114); ctx.stroke();
  const sway = Math.sin(time * 0.9) * 10;
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(l.x + 104, l.y - 106); ctx.lineTo(l.x + 104 + sway, l.y - 30); ctx.stroke();
  roundRect(ctx, l.x + 74 + sway, l.y - 30, 60, 46, 5, '#b07a45');
  ctx.strokeStyle = 'rgba(74,59,44,0.6)';
  ctx.strokeRect(l.x + 74 + sway, l.y - 30, 60, 46);
  for (const [dx, dy, c] of [[-90, 26, '#c96f2e'], [-52, 34, '#3f7d6b'], [30, 38, '#7d5ba6']]) {
    roundRect(ctx, l.x + dx, l.y + dy - 22, 44, 34, 5, c);
  }
}

function drawShrine(ctx, l, time, lit) {
  shadow(ctx, l.x, l.y + 44, 84, 22);
  ellipse(ctx, l.x, l.y + 30, 110, 40, '#c99a52');
  ellipse(ctx, l.x, l.y + 24, 88, 30, '#dcb06a');
  for (const dx of [-64, 64]) {
    roundRect(ctx, l.x + dx - 13, l.y - 84, 26, 118, 7, '#b07a45');
    roundRect(ctx, l.x + dx - 19, l.y - 96, 38, 16, 5, '#8a5a34');
  }
  roundRect(ctx, l.x - 92, l.y - 118, 184, 20, 8, '#8a5a34');
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.moveTo(l.x - 104, l.y - 116); ctx.lineTo(l.x, l.y - 162); ctx.lineTo(l.x + 104, l.y - 116);
  ctx.closePath(); ctx.fill();
  // the ember heart
  const pulse = 1 + Math.sin(time * 3.2) * 0.12;
  const grad = ctx.createRadialGradient(l.x, l.y - 26, 2, l.x, l.y - 26, 58 * pulse);
  grad.addColorStop(0, lit ? 'rgba(255,220,150,0.95)' : 'rgba(255,170,90,0.75)');
  grad.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(l.x, l.y - 26, 58 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = lit ? '#ffe9b0' : '#ff9a4d';
  ctx.beginPath();
  ctx.moveTo(l.x, l.y - 62 * pulse);
  ctx.quadraticCurveTo(l.x + 22 * pulse, l.y - 22, l.x, l.y + 8);
  ctx.quadraticCurveTo(l.x - 22 * pulse, l.y - 22, l.x, l.y - 62 * pulse);
  ctx.fill();
  roundRect(ctx, l.x - 34, l.y + 6, 68, 18, 6, '#8a5a34');
}

function drawArch(ctx, l, time) {
  shadow(ctx, l.x, l.y + 40, 92, 20);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(l.x + dir * 66, l.y + 40);
    ctx.rotate(dir * -0.32);
    const grad = ctx.createLinearGradient(0, -190, 0, 0);
    grad.addColorStop(0, 'rgba(190,240,255,0.95)');
    grad.addColorStop(1, 'rgba(110,190,225,0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(0, -196); ctx.lineTo(26, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(0, -196); ctx.lineTo(0, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const sparkle = 0.6 + Math.sin(time * 2.6) * 0.4;
  ctx.fillStyle = `rgba(255,255,255,${sparkle})`;
  ctx.beginPath(); ctx.arc(l.x, l.y - 148, 9, 0, Math.PI * 2); ctx.fill();
}

function drawObservatory(ctx, l, time, night, lit) {
  shadow(ctx, l.x, l.y + 52, 76, 21);
  roundRect(ctx, l.x - 58, l.y - 30, 116, 82, 10, '#dfe6ee');
  ctx.fillStyle = '#46598c';
  ctx.beginPath();
  ctx.arc(l.x, l.y - 28, 62, Math.PI, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a70a8';
  ctx.beginPath();
  ctx.arc(l.x - 16, l.y - 34, 46, Math.PI * 1.05, Math.PI * 1.62);
  ctx.lineTo(l.x - 16, l.y - 34);
  ctx.closePath(); ctx.fill();
  // telescope slit + tube
  ctx.save();
  ctx.translate(l.x + 18, l.y - 66);
  ctx.rotate(-0.62);
  roundRect(ctx, -9, -72, 18, 78, 8, '#c9a94e');
  roundRect(ctx, -12, -80, 24, 14, 5, '#8a6a44');
  ctx.restore();
  roundRect(ctx, l.x - 14, l.y + 12, 28, 40, 10, '#6b4a2e');
  for (const dx of [-38, 38]) roundRect(ctx, l.x + dx - 9, l.y + 2, 18, 18, 4, night > 0.3 || lit ? '#ffd97a' : '#bfe0ea');
  if (lit) {
    ctx.fillStyle = 'rgba(190,240,255,0.8)';
    ctx.beginPath(); ctx.arc(l.x + 52, l.y - 118, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGate(ctx, l) {
  for (const dx of [-58, 58]) {
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(l.x + dx - 10, l.y - 96, 20, 128);
    ctx.fillStyle = '#3a7d4a';
    ctx.beginPath(); ctx.arc(l.x + dx, l.y - 104, 26, 0, Math.PI * 2); ctx.fill();
  }
  roundRect(ctx, l.x - 84, l.y - 122, 168, 24, 8, '#8a5a34');
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PINEWOOD', l.x, l.y - 105);
}

function drawFalls(ctx, l, time) {
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath();
  ctx.moveTo(l.x - 90, l.y + 30); ctx.lineTo(l.x - 40, l.y - 120);
  ctx.lineTo(l.x + 40, l.y - 120); ctx.lineTo(l.x + 90, l.y + 30);
  ctx.closePath(); ctx.fill();
  const grad = ctx.createLinearGradient(0, l.y - 118, 0, l.y + 40);
  grad.addColorStop(0, '#bfeaf5');
  grad.addColorStop(1, '#57b3c4');
  ctx.fillStyle = grad;
  ctx.fillRect(l.x - 26, l.y - 118, 52, 152);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 14]);
  ctx.lineDashOffset = -time * 90;
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath(); ctx.moveTo(l.x + dx, l.y - 114); ctx.lineTo(l.x + dx, l.y + 30); ctx.stroke();
  }
  ctx.setLineDash([]);
  ellipse(ctx, l.x, l.y + 42, 74, 20, 'rgba(255,255,255,0.55)');
}

function drawBridge(ctx, l) {
  ctx.fillStyle = '#8a6a44';
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(0.72);
  ctx.fillRect(-120, -34, 240, 68);
  ctx.fillStyle = '#75572f';
  for (let i = -5; i <= 5; i++) ctx.fillRect(i * 22 - 2, -34, 4, 68);
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(-120, -42, 240, 9);
  ctx.fillRect(-120, 33, 240, 9);
  ctx.restore();
}

export function drawLandmark(ctx, l, time, night, state) {
  switch (l.kind) {
    case 'clocktower': drawClocktower(ctx, l, state.dayTime, night); break;
    case 'lighthouse': drawLighthouse(ctx, l, time, night, state.beaconsLit.includes('lighthouse')); break;
    case 'windmill': drawWindmill(ctx, l, time); break;
    case 'market': drawMarket(ctx, l, time, night); break;
    case 'fountain': drawFountain(ctx, l, time); break;
    case 'crane': drawCrane(ctx, l, time); break;
    case 'shrine': drawShrine(ctx, l, time, state.shrineLit); break;
    case 'arch': drawArch(ctx, l, time); break;
    case 'observatory': drawObservatory(ctx, l, time, night, state.beaconsLit.includes('observatory')); break;
    case 'gate': drawGate(ctx, l); break;
    case 'falls': drawFalls(ctx, l, time); break;
    case 'bridge': drawBridge(ctx, l); break;
  }
}

export function drawLandmarkLabel(ctx, l, view) {
  if (l.x < view.x - 80 || l.x > view.x + view.w + 80 || l.y < view.y - 160 || l.y > view.y + view.h + 60) return;
  const heights = { lighthouse: 262, clocktower: 214, windmill: 150, arch: 172, observatory: 132, shrine: 178, crane: 148, gate: 140, falls: 140 };
  const y = l.y - (heights[l.kind] ?? 96);
  ctx.font = 'bold 19px Georgia, serif';
  const w = ctx.measureText(l.name).width + 24;
  roundRect(ctx, l.x - w / 2, y - 17, w, 30, 15, 'rgba(38,32,24,0.62)');
  ctx.fillStyle = '#fdf6e3';
  ctx.textAlign = 'center';
  ctx.fillText(l.name, l.x, y + 4);
}

export { LANDMARKS };
