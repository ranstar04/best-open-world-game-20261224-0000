// The living valley: Wren the lantern-keeper, the roadster, and the
// townsfolk who wander their home patches. Movement, collision with
// buildings and the sea, and all character drawing live here.

import { WORLD } from './world-data.js';

export function makePlayer() {
  return {
    x: 1750, y: 1520, vx: 0, vy: 0, angle: -Math.PI / 2,
    walkPhase: 0, moving: false, sprinting: false, stamina: 1,
    inVehicle: false, name: 'Wren',
  };
}

export function makeRoadster() {
  return { x: 1620, y: 1560, angle: -0.4, speed: 0, steer: 0 };
}

export function makeFolk(defs) {
  return defs.map((d, i) => ({
    ...d,
    x: d.x, y: d.y, angle: i * 1.3, walkPhase: i * 2.1,
    wanderT: 2 + i, tx: d.x, ty: d.y, moving: false, lineIndex: 0,
  }));
}

const SOLID_LANDMARKS = [
  [1750, 1180, 52], [520, 1220, 52], [1780, 2080, 50], [2980, 1980, 74],
  [3180, 430, 66], [1750, 1400, 74], [2920, 700, 30],
];

export function collide(state, actor, radius) {
  actor.x = Math.max(120, Math.min(WORLD.w - 80, actor.x));
  actor.y = Math.max(110, Math.min(WORLD.h - 80, actor.y));
  // the sea is not for walking (the docks and lighthouse point are)
  const shore = 430 + Math.sin(actor.y / 210) * 46;
  if (actor.x < shore + radius && !(actor.y > 1120 && actor.y < 1340)) {
    actor.x = shore + radius;
  }
  for (const b of state.world.buildings) {
    const dx = actor.x - b.x, dy = actor.y - b.y;
    const px = b.w / 2 + radius - Math.abs(dx);
    const py = b.h / 2 + radius - Math.abs(dy);
    if (px > 0 && py > 0) {
      if (px < py) actor.x = b.x + Math.sign(dx || 1) * (b.w / 2 + radius);
      else actor.y = b.y + Math.sign(dy || 1) * (b.h / 2 + radius);
    }
  }
  for (const [x, y, r] of SOLID_LANDMARKS) {
    const dx = actor.x - x, dy = actor.y - y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < r + radius) {
      actor.x = x + (dx / d) * (r + radius);
      actor.y = y + (dy / d) * (r + radius);
    }
  }
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (p.inVehicle) return updateDriving(state, input, dt);

  const axis = input.axis();
  let mx = axis.x, my = axis.y;
  // held mouse walks toward the pointer
  if (!mx && !my && input.mouse.down && !state.mapOpen) {
    const target = state.screenToWorld(input.mouse.x, input.mouse.y);
    const dx = target.x - p.x, dy = target.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) { mx = dx / d; my = dy / d; }
  }
  p.sprinting = input.down('shift') && p.stamina > 0.02 && (mx || my);
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.32);
  else p.stamina = Math.min(1, p.stamina + dt * 0.22);

  const speed = p.sprinting ? 330 : 205;
  const accel = 9;
  p.vx += (mx * speed - p.vx) * Math.min(1, accel * dt);
  p.vy += (my * speed - p.vy) * Math.min(1, accel * dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const vel = Math.hypot(p.vx, p.vy);
  p.moving = vel > 24;
  if (p.moving) {
    p.angle = Math.atan2(p.vy, p.vx);
    p.walkPhase += dt * (p.sprinting ? 13 : 9.5);
    state.stepTimer -= dt * vel;
    if (state.stepTimer <= 0) {
      state.stepTimer = 118;
      state.audio.footstep();
      state.spawnDust(p.x, p.y + 16, 1);
    }
  }
  collide(state, p, 17);
}

function updateDriving(state, input, dt) {
  const car = state.roadster;
  const p = state.player;
  const throttle = (input.down('w', 'arrowup') ? 1 : 0) - (input.down('s', 'arrowdown') ? 1 : 0);
  const steerIn = (input.down('d', 'arrowright') ? 1 : 0) - (input.down('a', 'arrowleft') ? 1 : 0);
  const boost = input.down('shift') ? 1.45 : 1;
  car.speed += throttle * 430 * boost * dt;
  car.speed -= car.speed * (throttle ? 0.55 : 1.5) * dt;
  car.speed = Math.max(-190, Math.min(560 * boost, car.speed));
  if (Math.abs(car.speed) < 4 && !throttle) car.speed = 0;
  car.steer += (steerIn - car.steer) * Math.min(1, 8 * dt);
  car.angle += car.steer * dt * 2.1 * Math.sign(car.speed || 1) * Math.min(1, Math.abs(car.speed) / 240);
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  collide(state, car, 30);
  p.x = car.x;
  p.y = car.y;
  p.angle = car.angle;
  p.moving = Math.abs(car.speed) > 20;
  if (Math.abs(car.speed) > 300) state.spawnDust(car.x - Math.cos(car.angle) * 44, car.y - Math.sin(car.angle) * 44 + 12, 2);
  state.audio.setEngine(true, Math.abs(car.speed) / 560);
}

export function updateFolk(state, dt) {
  for (const folk of state.folk) {
    folk.wanderT -= dt;
    const nearPlayer = Math.hypot(folk.x - state.player.x, folk.y - state.player.y) < 150;
    if (folk.wanderT <= 0) {
      folk.wanderT = 3 + Math.random() * 5;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 170;
      folk.tx = folk.home[0] + Math.cos(a) * r;
      folk.ty = folk.home[1] + Math.sin(a) * r * 0.75;
    }
    const dx = folk.tx - folk.x, dy = folk.ty - folk.y;
    const d = Math.hypot(dx, dy);
    folk.moving = d > 12 && !nearPlayer;
    if (folk.moving) {
      folk.x += (dx / d) * 62 * dt;
      folk.y += (dy / d) * 62 * dt;
      folk.angle = Math.atan2(dy, dx);
      folk.walkPhase += dt * 8;
    } else if (nearPlayer) {
      folk.angle = Math.atan2(state.player.y - folk.y, state.player.x - folk.x);
    }
  }
}

function drawPerson(ctx, x, y, angle, walkPhase, moving, colors, scale = 1, lantern = false, time = 0) {
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(time * 2 + x) * 1.2;
  const swing = moving ? Math.sin(walkPhase) * 11 : 0;
  ctx.fillStyle = 'rgba(25,40,25,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 22 * scale, 19 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(scale, scale);
  const facing = Math.cos(angle) < -0.25 ? -1 : 1;
  ctx.scale(facing, 1);
  // legs
  ctx.strokeStyle = colors.legs;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(swing * 0.7, 21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-swing * 0.7, 21); ctx.stroke();
  // coat
  ctx.fillStyle = colors.coat;
  ctx.beginPath();
  ctx.moveTo(-13, 10);
  ctx.quadraticCurveTo(-15, -18, 0, -22);
  ctx.quadraticCurveTo(15, -18, 13, 10);
  ctx.quadraticCurveTo(0, 16, -13, 10);
  ctx.fill();
  // scarf / sash
  ctx.fillStyle = colors.scarf;
  ctx.fillRect(-11, -20, 22, 7);
  // arms
  ctx.strokeStyle = colors.coat;
  ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(9, -14); ctx.lineTo(15, 2 + swing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(-15, 2 - swing * 0.5); ctx.stroke();
  // head + hat
  ctx.fillStyle = colors.skin;
  ctx.beginPath(); ctx.arc(0, -32, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = colors.hair;
  ctx.beginPath(); ctx.arc(-1, -36, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = colors.hat;
  ctx.beginPath(); ctx.ellipse(0, -40, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9, -52, 18, 13);
  // eyes
  ctx.fillStyle = '#33261c';
  ctx.beginPath(); ctx.arc(4, -31, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9.5, -31, 1.7, 0, Math.PI * 2); ctx.fill();
  if (lantern) {
    const lx = 21, ly = 6 + swing * 0.5;
    const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
    grad.addColorStop(0, 'rgba(255,210,120,0.55)');
    grad.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(lx, ly, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(lx - 5, ly - 7, 10, 13);
    ctx.strokeStyle = '#4a3b2c';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 5, ly - 7, 10, 13);
  }
  ctx.restore();
}

export function drawPlayer(ctx, state) {
  const p = state.player;
  if (p.inVehicle) return;
  drawPerson(ctx, p.x, p.y, p.angle, p.walkPhase, p.moving, {
    coat: '#c94f42', scarf: '#f2c14e', legs: '#3c4a63',
    skin: '#f2c49b', hair: '#5a3a26', hat: '#2e6f79',
  }, 1.12, true, state.time);
  drawNameTag(ctx, p.x, p.y - 74, 'Wren', '#ffd97a');
}

export function drawFolk(ctx, folk, state) {
  drawPerson(ctx, folk.x, folk.y, folk.angle, folk.walkPhase, folk.moving, {
    coat: folk.color, scarf: folk.hat, legs: '#4a4038',
    skin: '#eebd93', hair: '#4a3423', hat: folk.hat,
  }, 1.05, false, state.time);
  const near = Math.hypot(folk.x - state.player.x, folk.y - state.player.y) < 240;
  if (near) drawNameTag(ctx, folk.x, folk.y - 70, folk.name, '#fdf6e3');
}

function drawNameTag(ctx, x, y, name, color) {
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(name).width + 18;
  ctx.fillStyle = 'rgba(38,32,24,0.58)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 13, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y + 4);
}

export function drawRoadster(ctx, state) {
  const car = state.roadster;
  const night = state.night;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(25,40,25,0.28)';
  ctx.beginPath();
  ctx.ellipse(4, 16, 58, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // headlight cones
  if (night > 0.25) {
    for (const dy of [-16, 16]) {
      const grad = ctx.createRadialGradient(52, dy, 4, 230, dy * 1.7, 210);
      grad.addColorStop(0, `rgba(255,232,170,${0.5 * night})`);
      grad.addColorStop(1, 'rgba(255,232,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(52, dy);
      ctx.lineTo(238, dy * 1.7 - 42);
      ctx.lineTo(238, dy * 1.7 + 42);
      ctx.closePath();
      ctx.fill();
    }
  }
  // wheels
  ctx.fillStyle = '#2b2b30';
  for (const [dx, dy] of [[34, -27], [34, 27], [-36, -27], [-36, 27]]) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2b30';
  }
  // body
  const bodyGrad = ctx.createLinearGradient(0, -30, 0, 30);
  bodyGrad.addColorStop(0, '#e0654f');
  bodyGrad.addColorStop(0.5, '#c94f42');
  bodyGrad.addColorStop(1, '#a53e33');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-56, -27, 116, 54, 22);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-56, -4, 116, 8);
  // cabin
  ctx.fillStyle = '#8a3b30';
  ctx.beginPath();
  ctx.roundRect(-30, -22, 52, 44, 16);
  ctx.fill();
  ctx.fillStyle = '#bfe0ea';
  ctx.beginPath();
  ctx.roundRect(-22, -18, 36, 36, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.roundRect(-18, -15, 14, 30, 7);
  ctx.fill();
  // driver silhouette
  if (state.player.inVehicle) {
    ctx.fillStyle = '#5a3a26';
    ctx.beginPath(); ctx.arc(-4, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e6f79';
    ctx.beginPath(); ctx.ellipse(-4, 0, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(-2, 0, 7, 0, Math.PI * 2); ctx.fill();
  }
  // lanterns + grille
  ctx.fillStyle = night > 0.25 ? '#ffe9a8' : '#fdf6e3';
  for (const dy of [-17, 17]) {
    ctx.beginPath(); ctx.arc(57, dy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(57, dy, 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.roundRect(50, -10, 10, 20, 4); ctx.fill();
  ctx.fillStyle = '#7a2e26';
  ctx.beginPath(); ctx.roundRect(-60, -12, 8, 24, 4); ctx.fill();
  ctx.restore();
}
