// EMBERVALE — The Lantern Road. Boot, game state, the loop, task logic
// and the deterministic screenshot scenes (?shot=cover|map|task|roadster).
// The world itself lives in world-data.js; drawing in terrain-render.js,
// actors.js, effects.js and hud-map.js.

import { buildWorld, TOWNSFOLK, SHARD_SPOTS, COIN_SPOTS, CHECKPOINTS, BEACONS, LANDMARKS } from './world-data.js';
import {
  drawGround, drawRoads, drawRoute, drawBuilding, drawTree, drawRock,
  drawCrystal, drawCactus, drawFlowers, drawLanternPost, drawLandmark, drawLandmarkLabel,
} from './terrain-render.js';
import { makePlayer, makeRoadster, makeFolk, updatePlayer, updateFolk, drawPlayer, drawFolk, drawRoadster } from './actors.js';
import { currentTask, taskTarget } from './quests.js';
import { Effects, nightAmount } from './effects.js';
import { ValleyAudio } from './audio.js';
import { Input } from './input.js';
import { drawHud } from './hud-map.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  world: buildWorld(),
  player: makePlayer(),
  roadster: makeRoadster(),
  folk: makeFolk(TOWNSFOLK),
  effects: new Effects(),
  audio: new ValleyAudio(),
  task: 0,
  coins: 0,
  shards: 0,
  shardsTaken: [],
  coinsTaken: [],
  flags: 0,
  beaconsLit: [],
  shrineLit: false,
  dayTime: 0.34,
  night: 0,
  time: 0,
  weather: 'clear',
  weatherT: 46,
  camera: { x: 1750, y: 1400, zoom: 0.92 },
  view: { x: 0, y: 0, w: 1280, h: 720 },
  mapOpen: false,
  helpOpen: false,
  paused: false,
  dialogue: null,
  toast: null,
  prompt: null,
  waypoint: null,
  stepTimer: 0,
  gullT: 9,
  saveT: 0,
  raceStart: 0,
  finished: false,
};

state.spawnDust = (x, y, n) => state.effects.dust(x, y, n);
state.screenToWorld = (sx, sy) => ({
  x: state.camera.x + (sx - canvas.clientWidth / 2) / state.camera.zoom,
  y: state.camera.y + (sy - canvas.clientHeight / 2) / state.camera.zoom,
});

const input = new Input(canvas, {
  onAnyInput: () => state.audio.unlock(),
  onPointerDown: (sx, sy) => {
    if (state.mapOpen || state.helpOpen) return;
    const p = state.screenToWorld(sx, sy);
    state.waypoint = p;
    state.effects.sparkle(p.x, p.y, '#b79ce0');
  },
  onZoom: (factor) => {
    state.camera.zoom = Math.max(0.55, Math.min(1.5, state.camera.zoom * factor));
  },
});

function toast(text, seconds = 3.4) {
  state.toast = { text, until: state.time + seconds };
  statusEl.textContent = text;
}

function say(folk) {
  const line = folk.lines[Math.min(folk.lineIndex, folk.lines.length - 1)];
  state.dialogue = { name: folk.name, text: line, color: folk.color, hat: folk.hat, folk };
  state.audio.talk();
}

function completeTask(message) {
  const task = currentTask(state);
  state.audio.taskDone();
  state.effects.burst(state.player.x, state.player.y - 40, '#ffd97a', 34, 240);
  state.effects.burst(state.player.x, state.player.y - 40, '#7dd6a0', 22, 180);
  state.task = Math.min(state.task + 1, 7);
  toast(message ?? `✓ ${task.title} — ${task.reward}`, 4.2);
  save();
}

function nearestFolk() {
  let best = null, bestD = 118;
  for (const folk of state.folk) {
    const d = Math.hypot(folk.x - state.player.x, folk.y - state.player.y);
    if (d < bestD) { bestD = d; best = folk; }
  }
  return best;
}

function interact() {
  const task = currentTask(state);
  const folk = nearestFolk();
  // task interactions first
  if (task.id === 'mayor' && folk?.id === 'mayor') {
    say(folk);
    folk.lineIndex = 2;
    completeTask('Mayor Luma: “Oil for the Sunspire, Wren — west along the lantern road!”');
    return;
  }
  if (task.id === 'oil' && folk?.id === 'bram') {
    say(folk);
    folk.lineIndex = 2;
    state.coins += 25;
    if (!state.beaconsLit.includes('lighthouse')) state.beaconsLit.push('lighthouse');
    state.audio.beacon();
    completeTask('Keeper Bram lights the Sunspire! +25 coins. Now: ember shards in the dunes.');
    return;
  }
  if (task.id === 'shrine' && Math.hypot(state.player.x - 2980, state.player.y - 1980) < 170) {
    state.shrineLit = true;
    state.coins += 40;
    state.audio.beacon();
    state.effects.burst(2980, 1920, '#ff9a4d', 46, 300);
    completeTask('The Ember Shrine wakes in a ring of sparks! +40 coins');
    return;
  }
  if (task.id === 'beacons') {
    const beacon = BEACONS.find((b) => !state.beaconsLit.includes(b.id)
      && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 190);
    if (beacon) {
      state.beaconsLit.push(beacon.id);
      state.audio.beacon();
      state.effects.burst(beacon.x, beacon.y - 120, '#ffe9a8', 40, 280);
      if (state.beaconsLit.length >= 3) {
        completeTask('All three beacons burn! Return to Mayor Luma for the festival.');
      } else {
        toast(`${beacon.label} lit — ${state.beaconsLit.length} of 3`);
      }
      save();
      return;
    }
  }
  if (task.id === 'festival' && folk?.id === 'mayor') {
    state.finished = true;
    state.dayTime = 0.86;
    say({ ...folk, lines: ['Every beacon burns, Wren. Look — the whole valley is answering!'] });
    completeTask('Festival night in Embervale — you lit the lantern road!');
    for (let i = 0; i < 5; i++) {
      setTimeout(() => state.effects.burst(
        state.player.x + (Math.random() - 0.5) * 700,
        state.player.y - 260 - Math.random() * 160,
        ['#ffd97a', '#e88bb0', '#7dd6a0', '#8fd0f0'][i % 4], 40, 320), i * 420);
    }
    return;
  }
  if (folk) {
    if (state.dialogue?.folk === folk) {
      folk.lineIndex = Math.min(folk.lineIndex + 1, folk.lines.length - 1);
    }
    say(folk);
  }
}

function toggleVehicle() {
  const p = state.player;
  if (p.inVehicle) {
    p.inVehicle = false;
    p.x = state.roadster.x + Math.cos(state.roadster.angle + Math.PI / 2) * 52;
    p.y = state.roadster.y + Math.sin(state.roadster.angle + Math.PI / 2) * 52;
    state.roadster.speed = 0;
    state.audio.setEngine(false, 0);
    toast('You hop out of the roadster');
  } else if (Math.hypot(p.x - state.roadster.x, p.y - state.roadster.y) < 110) {
    p.inVehicle = true;
    state.audio.unlock();
    toast('Roadster! W/S throttle · A/D steer · Shift boost · Space horn');
  }
}

function updatePickups() {
  const p = state.player;
  const reach = p.inVehicle ? 58 : 42;
  COIN_SPOTS.forEach(([x, y], i) => {
    if (state.coinsTaken.includes(i)) return;
    if (Math.hypot(p.x - x, p.y - y) < reach) {
      state.coinsTaken.push(i);
      state.coins += 5;
      state.audio.coin();
      state.effects.sparkle(x, y - 14, '#ffd97a');
    }
  });
  const task = currentTask(state);
  if (task.id === 'shards') {
    SHARD_SPOTS.forEach(([x, y], i) => {
      if (state.shardsTaken.includes(i)) return;
      if (Math.hypot(p.x - x, p.y - y) < reach + 8) {
        state.shardsTaken.push(i);
        state.shards += 1;
        state.audio.shard();
        state.effects.burst(x, y - 18, '#ff9a4d', 24, 210);
        if (state.shards >= 5) completeTask('Five ember shards hum in your satchel — to the Ember Shrine!');
        else toast(`Ember shard ${state.shards} of 5`);
      }
    });
  }
  if (task.id === 'race') {
    const flag = CHECKPOINTS[state.flags];
    if (flag && Math.hypot(p.x - flag.x, p.y - flag.y) < 120) {
      state.flags += 1;
      state.audio.flag();
      state.effects.burst(flag.x, flag.y - 60, '#7dd6a0', 30, 250);
      if (state.flags >= CHECKPOINTS.length) {
        const seconds = Math.max(1, Math.round(state.time - state.raceStart));
        state.coins += 60;
        completeTask(`Checkpoint run complete in ${seconds}s! +60 coins`);
      } else {
        toast(`${flag.label} — ${state.flags} of 4. Next: ${CHECKPOINTS[state.flags].label}`);
      }
      save();
    }
  }
  if (state.waypoint && Math.hypot(p.x - state.waypoint.x, p.y - state.waypoint.y) < 34) {
    state.waypoint = null;
  }
}

function updatePrompt() {
  const task = currentTask(state);
  const folk = nearestFolk();
  state.prompt = null;
  if (state.player.inVehicle) return;
  if (Math.hypot(state.player.x - state.roadster.x, state.player.y - state.roadster.y) < 110) {
    state.prompt = 'F — drive the roadster';
  }
  if (folk) state.prompt = `E — talk to ${folk.name}`;
  if (task.id === 'shrine' && Math.hypot(state.player.x - 2980, state.player.y - 1980) < 170) {
    state.prompt = 'E — offer the ember shards';
  }
  if (task.id === 'beacons') {
    const beacon = BEACONS.find((b) => !state.beaconsLit.includes(b.id)
      && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 190);
    if (beacon) state.prompt = `E — light the ${beacon.label}`;
  }
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem('embervale-save', JSON.stringify({
      task: state.task, coins: state.coins, shards: state.shards,
      shardsTaken: state.shardsTaken, coinsTaken: state.coinsTaken,
      flags: state.flags, beaconsLit: state.beaconsLit, shrineLit: state.shrineLit,
      x: state.player.x, y: state.player.y,
      carX: state.roadster.x, carY: state.roadster.y,
    }));
  } catch { /* private mode: play on without saving */ }
}

function load() {
  if (shot) return;
  try {
    const data = JSON.parse(localStorage.getItem('embervale-save') ?? 'null');
    if (!data) return;
    Object.assign(state, {
      task: data.task ?? 0, coins: data.coins ?? 0, shards: data.shards ?? 0,
      shardsTaken: data.shardsTaken ?? [], coinsTaken: data.coinsTaken ?? [],
      flags: data.flags ?? 0, beaconsLit: data.beaconsLit ?? [],
      shrineLit: data.shrineLit ?? false,
    });
    if (data.x) { state.player.x = data.x; state.player.y = data.y; }
    if (data.carX) { state.roadster.x = data.carX; state.roadster.y = data.carY; }
  } catch { /* a fresh valley */ }
}

function restart() {
  try { localStorage.removeItem('embervale-save'); } catch { /* ignore */ }
  Object.assign(state, {
    task: 0, coins: 0, shards: 0, shardsTaken: [], coinsTaken: [],
    flags: 0, beaconsLit: [], shrineLit: false, finished: false,
    dayTime: 0.34, dialogue: null, waypoint: null,
  });
  state.player = makePlayer();
  state.roadster = makeRoadster();
  toast('A new morning in Embervale');
}

function update(dt) {
  state.time += dt;
  if (!shot) state.dayTime = (state.dayTime + dt / 420) % 1;
  state.night = nightAmount(state.dayTime);

  // weather rolls through the valley
  state.weatherT -= dt;
  if (state.weatherT <= 0 && !shot) {
    state.weatherT = 40 + Math.random() * 50;
    const next = ['clear', 'clear', 'cloudy', 'rain'][Math.floor(Math.random() * 4)];
    if (next !== state.weather) {
      state.weather = next;
      state.audio.setWeather(next === 'rain');
      if (next === 'rain') toast('Rain over Embervale — the lanterns hiss');
    }
  }

  if (input.take('m')) state.mapOpen = !state.mapOpen;
  if (input.take('h')) state.helpOpen = !state.helpOpen;
  if (input.take('p')) state.paused = !state.paused;
  if (input.take('n')) toast(state.audio.toggle() ? 'Sound on' : 'Sound off');
  if (input.take('t')) {
    state.dayTime = (state.dayTime + 2 / 24) % 1;
    toast('Time flows on…');
  }
  if (input.take('r')) restart();
  if (state.paused || state.mapOpen || state.helpOpen) return;

  if (input.take('e')) interact();
  if (input.take('f')) toggleVehicle();
  if (input.take(' ') && state.player.inVehicle) state.audio.horn();

  const wasRace = currentTask(state).id === 'race';
  updatePlayer(state, input, dt);
  updateFolk(state, dt);
  updatePickups();
  if (!wasRace && currentTask(state).id === 'race') state.raceStart = state.time;
  updatePrompt();

  // gulls near the coast
  state.gullT -= dt;
  if (state.gullT <= 0) {
    state.gullT = 7 + Math.random() * 9;
    if (state.player.x < 1000) state.audio.gull();
  }

  // camera follows with a look-ahead
  const p = state.player;
  const lookX = p.x + Math.cos(p.angle) * (p.inVehicle ? 90 : 34);
  const lookY = p.y + Math.sin(p.angle) * (p.inVehicle ? 60 : 24);
  const k = Math.min(1, dt * 4.2);
  state.camera.x += (lookX - state.camera.x) * k;
  state.camera.y += (lookY - state.camera.y) * k;

  state.effects.update(dt, state);
  state.saveT -= dt;
  if (state.saveT <= 0) { state.saveT = 6; save(); }
}

function drawPickups() {
  COIN_SPOTS.forEach(([x, y], i) => {
    if (state.coinsTaken.includes(i)) return;
    const bob = Math.sin(state.time * 3 + i * 1.4) * 5;
    ctx.fillStyle = 'rgba(25,40,25,0.2)';
    ctx.beginPath(); ctx.ellipse(x, y + 12, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.strokeStyle = '#a67c2e';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y - 12 + bob, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a67c2e';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('E', x, y - 7 + bob);
  });
  if (currentTask(state).id === 'shards' || state.shards < 5) {
    SHARD_SPOTS.forEach(([x, y], i) => {
      if (state.shardsTaken.includes(i)) return;
      const pulse = 1 + Math.sin(state.time * 4 + i * 2) * 0.14;
      const grad = ctx.createRadialGradient(x, y - 20, 2, x, y - 20, 52 * pulse);
      grad.addColorStop(0, 'rgba(255,190,110,0.8)');
      grad.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y - 20, 52 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a4d';
      ctx.beginPath();
      ctx.moveTo(x, y - 48 * pulse);
      ctx.lineTo(x + 15 * pulse, y - 14);
      ctx.lineTo(x, y + 2);
      ctx.lineTo(x - 15 * pulse, y - 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.moveTo(x, y - 48 * pulse);
      ctx.lineTo(x + 7 * pulse, y - 14);
      ctx.lineTo(x, y + 2);
      ctx.lineTo(x - 7 * pulse, y - 14);
      ctx.closePath(); ctx.fill();
    });
  }
  if (currentTask(state).id === 'race') {
    CHECKPOINTS.forEach((flag, i) => {
      const active = i === state.flags;
      const done = i < state.flags;
      ctx.strokeStyle = done ? '#3f7d6b' : active ? '#ffbe3c' : 'rgba(253,246,227,0.75)';
      ctx.lineWidth = active ? 7 : 5;
      ctx.beginPath();
      ctx.ellipse(flag.x, flag.y, 96, 58, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const dir of [-1, 1]) {
        const x = flag.x + dir * 96;
        ctx.strokeStyle = '#4a3b2c';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x, flag.y); ctx.lineTo(x, flag.y - 104); ctx.stroke();
        ctx.fillStyle = done ? '#3f7d6b' : active ? '#ffbe3c' : '#fdf6e3';
        const wave = Math.sin(state.time * 6 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(x, flag.y - 104);
        ctx.lineTo(x + dir * -44, flag.y - 92 + wave);
        ctx.lineTo(x, flag.y - 78);
        ctx.closePath(); ctx.fill();
      }
      if (active) {
        ctx.fillStyle = '#fdf6e3';
        ctx.font = 'bold 19px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(flag.label, flag.x, flag.y - 124);
      }
    });
  }
  // target beacon of light
  const target = taskTarget(state);
  const grad = ctx.createLinearGradient(0, target[1] - 330, 0, target[1]);
  grad.addColorStop(0, 'rgba(255,205,110,0)');
  grad.addColorStop(1, 'rgba(255,205,110,0.5)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(target[0] - 26, target[1]);
  ctx.lineTo(target[0] - 7, target[1] - 330);
  ctx.lineTo(target[0] + 7, target[1] - 330);
  ctx.lineTo(target[0] + 26, target[1]);
  ctx.closePath(); ctx.fill();
  const bob = Math.sin(state.time * 3.4) * 8;
  ctx.fillStyle = '#ffbe3c';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(target[0], target[1] - 96 + bob);
  ctx.lineTo(target[0] + 17, target[1] - 122 + bob);
  ctx.lineTo(target[0] - 17, target[1] - 122 + bob);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (state.waypoint) {
    ctx.strokeStyle = '#b79ce0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(state.waypoint.x, state.waypoint.y, 20 + Math.sin(state.time * 5) * 4, 0, Math.PI * 2); ctx.stroke();
  }
}

let DPR = 1;

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const zoom = state.camera.zoom;
  const view = {
    x: state.camera.x - w / 2 / zoom,
    y: state.camera.y - h / 2 / zoom,
    w: w / zoom,
    h: h / zoom,
  };
  state.view = view;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#79a855';
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(zoom * DPR, 0, 0, zoom * DPR, (w / 2 - state.camera.x * zoom) * DPR, (h / 2 - state.camera.y * zoom) * DPR);

  drawGround(ctx, view, state.time);
  drawRoads(ctx);
  const task = currentTask(state);
  let route = [...task.route];
  if (['race', 'beacons', 'shards'].includes(task.id)) {
    route = [[state.player.x, state.player.y], taskTarget(state)];
  } else if (route.length > 1) {
    route[0] = [state.player.x, state.player.y];
  }

  // y-sorted world objects
  const items = [];
  const inView = (x, y, pad = 190) => x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;
  for (const b of state.world.buildings) if (inView(b.x, b.y)) items.push({ y: b.y + b.h / 2, draw: () => drawBuilding(ctx, b, state.night) });
  for (const t of state.world.trees) if (inView(t.x, t.y)) items.push({ y: t.y + 18, draw: () => drawTree(ctx, t, state.time) });
  for (const r of state.world.rocks) if (inView(r.x, r.y)) items.push({ y: r.y + 12, draw: () => drawRock(ctx, r) });
  for (const c of state.world.crystals) if (inView(c.x, c.y)) items.push({ y: c.y + 12, draw: () => drawCrystal(ctx, c, state.time) });
  for (const c of state.world.cacti) if (inView(c.x, c.y)) items.push({ y: c.y + 14, draw: () => drawCactus(ctx, c) });
  for (const f of state.world.flowers) if (inView(f.x, f.y, 90)) items.push({ y: f.y, draw: () => drawFlowers(ctx, f) });
  for (const l of state.world.lanterns) if (inView(l.x, l.y, 120)) items.push({ y: l.y, draw: () => drawLanternPost(ctx, l, state.night, state.time) });
  for (const l of LANDMARKS) if (inView(l.x, l.y, 340)) items.push({ y: l.y + 56, draw: () => drawLandmark(ctx, l, state.time, state.night, state) });
  for (const folk of state.folk) if (inView(folk.x, folk.y)) items.push({ y: folk.y + 20, draw: () => drawFolk(ctx, folk, state) });
  items.push({ y: state.roadster.y + 24, draw: () => drawRoadster(ctx, state) });
  if (!state.player.inVehicle) items.push({ y: state.player.y + 20, draw: () => drawPlayer(ctx, state) });
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  drawRoute(ctx, route, state.time);
  drawPickups();
  state.effects.drawParticles(ctx);
  state.effects.drawCloudShadows(ctx);
  state.effects.drawBirds(ctx, state.time, state.night);
  state.effects.drawFireflies(ctx, view, state.time, state.night);
  for (const l of LANDMARKS) drawLandmarkLabel(ctx, l, view);

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  state.effects.drawSkyTint(ctx, w, h, state.dayTime, state.night);
  if (state.weather === 'rain') state.effects.drawRain(ctx, w, h, 1 / 60, state.time);
  drawHud(ctx, state, w, h);
}

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * DPR);
  canvas.height = Math.floor(window.innerHeight * DPR);
}

window.addEventListener('resize', resize);
resize();
load();
// A small handle for automated QA (and curious players in the console):
// the live game state, so a headless test can walk the task chain.
window.__embervale = state;

// ---- deterministic screenshot scenes: real game state, posed ----
function poseShot(name) {
  const p = state.player;
  if (name === 'cover') {
    state.task = 1;
    state.coins = 35;
    state.dayTime = 0.36;
    p.x = 1600; p.y = 1540; p.angle = -2.5; p.moving = true; p.walkPhase = 2.2;
    state.roadster.x = 1920; state.roadster.y = 1630; state.roadster.angle = -2.85;
    state.camera = { x: 1660, y: 1400, zoom: 0.74 };
    state.waypoint = { x: 1280, y: 1720 };
  } else if (name === 'map') {
    state.task = 4;
    state.coins = 105;
    state.shards = 5;
    state.shrineLit = true;
    state.beaconsLit = ['lighthouse'];
    state.dayTime = 0.46;
    p.x = 2380; p.y = 2050; p.angle = 0.2;
    state.roadster.x = 2380; state.roadster.y = 2050; state.roadster.angle = 0.2;
    p.inVehicle = true;
    state.camera = { x: 2380, y: 2050, zoom: 0.8 };
    state.mapOpen = true;
  } else if (name === 'task') {
    state.task = 1;
    state.coins = 60;
    state.dayTime = 0.74;
    p.x = 712; p.y = 1370; p.angle = -2.7;
    state.roadster.x = 830; state.roadster.y = 1460; state.roadster.angle = -2.9;
    state.camera = { x: 660, y: 1220, zoom: 0.84 };
    const bram = state.folk.find((f) => f.id === 'bram');
    bram.x = 606; bram.y = 1306; bram.angle = 0.5;
    state.dialogue = {
      name: 'Keeper Bram', color: bram.color, hat: bram.hat, folk: bram,
      text: 'Oil! Now the Sunspire can sweep the whole bay again. Press E and watch her light.',
    };
    state.prompt = 'E — deliver the lamp oil';
  } else if (name === 'roadster') {
    state.task = 4;
    state.flags = 1;
    state.coins = 140;
    state.shards = 5;
    state.shrineLit = true;
    state.beaconsLit = ['lighthouse'];
    state.dayTime = 0.58;
    p.inVehicle = true;
    state.roadster.x = 1915; state.roadster.y = 1925; state.roadster.angle = 2.05; state.roadster.speed = 430;
    p.x = 1915; p.y = 1925; p.angle = 2.05;
    state.camera = { x: 1920, y: 1960, zoom: 0.8 };
    toast('Windmill flag — 1 of 4. Next: Harbor flag', 999);
  }
  state.night = nightAmount(state.dayTime);
  state.time = 12.5;
}
if (shot) poseShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else {
    state.time += dt;
    state.night = nightAmount(state.dayTime);
    state.effects.update(dt, state);
    updateFolk(state, dt * 0.4);
  }
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (!shot && state.task === 0 && state.coins === 0) {
  toast('Welcome to Embervale, Wren — Mayor Luma waits by the fountain', 5);
}
