// The heads-up display and the maps: task card with the lantern route,
// a live minimap, the big parchment map, dialogue, toasts and help.
// Drawn in screen space after the world, so it stays readable at any zoom.

import { WORLD, DISTRICTS, LANDMARKS, ROADS, districtAt } from './world-data.js';
import { currentTask, taskTarget, taskProgress, TASKS } from './quests.js';
import { clockLabel } from './effects.js';

const INK = '#2e2620';
const PAPER = 'rgba(253,246,227,0.94)';
const GOLD = '#c98f1e';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(30,24,18,0.35)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(120,92,55,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawHud(ctx, state, w, h) {
  const task = currentTask(state);
  const target = taskTarget(state);
  const dist = Math.round(Math.hypot(target[0] - state.player.x, target[1] - state.player.y) / 10);
  const district = districtAt(state.player.x, state.player.y);

  // title + district, top left
  panel(ctx, 18, 16, 252, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('EMBERVALE', 36, 48);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#7a5a38';
  ctx.fillText(`The Lantern Road · ${district.name}`, 36, 72);

  // task card, top centre (narrows on small windows so it never
  // collides with the title panel or the minimap)
  const cardW = Math.max(300, Math.min(560, w - 620));
  const cardX = (w - cardW) / 2;
  panel(ctx, cardX, 16, cardW, 104);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`TASK ${Math.min(state.task + 1, TASKS.length - 1)} OF ${TASKS.length - 1}${taskProgress(state) ? `  ·  ${taskProgress(state).toUpperCase()}` : ''}`, cardX + 20, 42);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(task.title, cardX + 20, 72);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#5a4a38';
  wrapText(ctx, `${task.objective}  (${dist} m)`, cardX + 20, 96, cardW - 40, 20);
  // progress dots (only when the card is wide enough that they cannot
  // sit on top of the TASK label)
  if (cardW >= 420) {
    for (let i = 0; i < TASKS.length - 1; i++) {
      ctx.fillStyle = i < state.task ? '#3f7d6b' : i === state.task ? '#ffbe3c' : 'rgba(120,92,55,0.3)';
      ctx.beginPath();
      ctx.arc(cardX + cardW - 24 - (TASKS.length - 2 - i) * 20, 38, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMinimap(ctx, state, w - 232, 16, 214, 172, target);
  drawStatusBar(ctx, state, w, h);
  if (state.dialogue) drawDialogue(ctx, state, w, h);
  if (state.toast && state.time < state.toast.until) drawToast(ctx, state, w);
  if (state.prompt) drawPrompt(ctx, state, w, h);
  if (state.mapOpen) drawBigMap(ctx, state, w, h, target);
  if (state.helpOpen) drawHelp(ctx, w, h);
  if (state.paused) {
    ctx.fillStyle = 'rgba(20,18,28,0.45)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', w / 2, h / 2);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Press P to keep wandering', w / 2, h / 2 + 36);
  }
  // objective edge arrow
  if (!state.mapOpen) drawEdgeArrow(ctx, state, w, h, target);
}

function mapTransform(x, y, w, h) {
  const scale = Math.min(w / WORLD.w, h / WORLD.h);
  return {
    scale,
    ox: x + (w - WORLD.w * scale) / 2,
    oy: y + (h - WORLD.h * scale) / 2,
  };
}

function drawMapBase(ctx, x, y, w, h, state, target, labels) {
  const { scale, ox, oy } = mapTransform(x, y, w, h);
  const px = (wx) => ox + wx * scale;
  const py = (wy) => oy + wy * scale;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = '#8fbc62';
  ctx.fillRect(x, y, w, h);
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    ctx.beginPath();
    ctx.ellipse(px(d.x), py(d.y), d.rx * scale, d.ry * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sea
  ctx.fillStyle = '#2e86a3';
  ctx.beginPath();
  ctx.moveTo(px(-60), py(-60));
  ctx.lineTo(px(430), py(-60));
  for (let wy = -60; wy <= WORLD.h + 60; wy += 160) ctx.lineTo(px(430 + Math.sin(wy / 210) * 46), py(wy));
  ctx.lineTo(px(-60), py(WORLD.h + 60));
  ctx.closePath(); ctx.fill();
  // river + lake
  ctx.strokeStyle = '#57b3c4';
  ctx.lineWidth = Math.max(2, 46 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px(2380), py(860));
  ctx.quadraticCurveTo(px(2050), py(1180), px(1620), py(1420));
  ctx.quadraticCurveTo(px(1280), py(1620), px(1080), py(1860));
  ctx.quadraticCurveTo(px(900), py(2080), px(470), py(2180));
  ctx.stroke();
  // roads
  ctx.strokeStyle = '#e4cfa4';
  ctx.lineWidth = Math.max(2, 40 * scale);
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([wx, wy], i) => (i === 0 ? ctx.moveTo(px(wx), py(wy)) : ctx.lineTo(px(wx), py(wy))));
    ctx.stroke();
  }
  // lantern route
  const task = currentTask(state);
  if (task.route.length > 1) {
    ctx.strokeStyle = '#e8930c';
    ctx.lineWidth = Math.max(2.5, 11 * scale);
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -state.time * 26;
    ctx.beginPath();
    task.route.forEach(([wx, wy], i) => (i === 0 ? ctx.moveTo(px(wx), py(wy)) : ctx.lineTo(px(wx), py(wy))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // waypoint
  if (state.waypoint) {
    ctx.strokeStyle = '#7d5ba6';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px(state.waypoint.x), py(state.waypoint.y), 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px(state.waypoint.x) - 11, py(state.waypoint.y));
    ctx.lineTo(px(state.waypoint.x) + 11, py(state.waypoint.y));
    ctx.moveTo(px(state.waypoint.x), py(state.waypoint.y) - 11);
    ctx.lineTo(px(state.waypoint.x), py(state.waypoint.y) + 11);
    ctx.stroke();
  }
  // landmarks
  for (const l of LANDMARKS) {
    ctx.fillStyle = '#fdf6e3';
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px(l.x), py(l.y), labels ? 6 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (labels) {
      ctx.fillStyle = INK;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      const dx = l.id === 'fountain' ? -64 : l.id === 'market' ? 66 : l.id === 'clocktower' ? 0 : 0;
      const dy = l.id === 'clocktower' ? -14 : -12;
      ctx.fillText(l.name, px(l.x) + dx, py(l.y) + dy);
    }
  }
  if (labels) {
    ctx.font = 'italic bold 19px Georgia, serif';
    ctx.fillStyle = 'rgba(46,38,32,0.75)';
    for (const d of DISTRICTS) ctx.fillText(d.name.toUpperCase(), px(d.x), py(d.y + d.ry * 0.62));
  }
  // target marker
  const pulse = 1 + Math.sin(state.time * 5) * 0.18;
  ctx.fillStyle = '#ffbe3c';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(px(target[0]), py(target[1]));
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(4, -4); ctx.lineTo(13, -4); ctx.lineTo(6, 2);
  ctx.lineTo(8, 11); ctx.lineTo(0, 6); ctx.lineTo(-8, 11); ctx.lineTo(-6, 2);
  ctx.lineTo(-13, -4); ctx.lineTo(-4, -4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // player arrow
  ctx.save();
  ctx.translate(px(state.player.x), py(state.player.y));
  ctx.rotate(state.player.angle);
  ctx.fillStyle = '#c94f42';
  ctx.strokeStyle = '#fdf6e3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-4, 0); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  return { px, py, scale };
}

function drawMinimap(ctx, state, x, y, w, h, target) {
  panel(ctx, x, y, w, h + 30);
  drawMapBase(ctx, x + 8, y + 8, w - 16, h - 4, state, target, false);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP · M', x + 14, y + h + 22);
  ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + w - 14, y + h + 22);
}

function drawBigMap(ctx, state, w, h, target) {
  ctx.fillStyle = 'rgba(24,20,30,0.62)';
  ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w - 90, 1120), mh = Math.min(h - 170, 700);
  const x = (w - mw) / 2, y = (h - mh) / 2 - 16;
  panel(ctx, x - 14, y - 14, mw + 28, mh + 86, 20);
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERVALE — The Lantern Road', w / 2, y + 26);
  drawMapBase(ctx, x, y + 42, mw, mh - 42, state, target, true);
  const task = currentTask(state);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#5a4a38';
  ctx.fillText(`★ ${task.title} — ${task.objective}`, w / 2, y + mh + 52);
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Dashed gold line: the lantern route · red arrow: you · click the world to set a waypoint · M to close', w / 2, y + mh + 74);
}

function drawStatusBar(ctx, state, w, h) {
  const clock = clockLabel(state.dayTime);
  panel(ctx, 18, h - 92, 330, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`Coins ${state.coins}    Shards ${state.shards}    Flags ${state.flags}/4`, 36, h - 58);
  ctx.font = '14.5px Georgia, serif';
  ctx.fillStyle = '#5a4a38';
  ctx.fillText(state.player.inVehicle ? 'W/S throttle · A/D steer · F hop out' : 'WASD walk · Shift sprint · E talk · F drive', 36, h - 32);
  // stamina
  ctx.fillStyle = 'rgba(120,92,55,0.3)';
  ctx.beginPath(); ctx.roundRect(36, h - 24, 150, 6, 3); ctx.fill();
  ctx.fillStyle = '#3f7d6b';
  ctx.beginPath(); ctx.roundRect(36, h - 24, 150 * state.player.stamina, 6, 3); ctx.fill();

  panel(ctx, w - 268, h - 92, 250, 74);
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'right';
  const weatherIcon = state.weather === 'rain' ? 'Rain' : state.weather === 'cloudy' ? 'Cloudy' : 'Clear';
  ctx.fillText(`${clock.name} ${clock.time} · ${weatherIcon}`, w - 36, h - 58);
  ctx.font = '14.5px Georgia, serif';
  ctx.fillStyle = '#5a4a38';
  const speed = state.player.inVehicle ? `${Math.abs(Math.round(state.roadster.speed / 9))} km/h · ` : '';
  ctx.fillText(`${speed}T time · H help · N sound ${state.audio.enabled ? 'on' : 'off'}`, w - 36, h - 32);
}

function drawDialogue(ctx, state, w, h) {
  const d = state.dialogue;
  const bw = Math.min(760, w - 160), x = (w - bw) / 2, y = h - 218;
  panel(ctx, x, y, bw, 108, 18);
  ctx.fillStyle = d.color ?? GOLD;
  ctx.beginPath(); ctx.arc(x + 44, y + 44, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + 44, y + 40, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.hat ?? '#7a5a38';
  ctx.beginPath(); ctx.ellipse(x + 44, y + 29, 17, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x + 35, y + 15, 18, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(d.name, x + 84, y + 38);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#43372a';
  wrapText(ctx, d.text, x + 84, y + 66, bw - 116, 23);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#8a7355';
  ctx.textAlign = 'right';
  ctx.fillText('E ▸', x + bw - 20, y + 92);
}

function drawToast(ctx, state, w) {
  const t = state.toast;
  ctx.font = 'bold 21px Georgia, serif';
  const tw = ctx.measureText(t.text).width + 52;
  panel(ctx, (w - tw) / 2, 140, tw, 50, 25);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(t.text, w / 2, 172);
}

function drawPrompt(ctx, state, w, h) {
  ctx.font = 'bold 18px Georgia, serif';
  const tw = ctx.measureText(state.prompt).width + 44;
  const x = (w - tw) / 2, y = h - 150;
  ctx.fillStyle = 'rgba(38,32,24,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, tw, 42, 21); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.textAlign = 'center';
  ctx.fillText(state.prompt, w / 2, y + 27);
}

function drawEdgeArrow(ctx, state, w, h, target) {
  const view = state.view;
  if (target[0] > view.x && target[0] < view.x + view.w && target[1] > view.y && target[1] < view.y + view.h) return;
  const angle = Math.atan2(target[1] - state.player.y, target[0] - state.player.x);
  const cx = w / 2, cy = h / 2;
  const rx = w / 2 - 74, ry = h / 2 - 74;
  const x = cx + Math.cos(angle) * rx;
  const y = cy + Math.sin(angle) * ry;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffbe3c';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(-12, -15); ctx.lineTo(-4, 0); ctx.lineTo(-12, 15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  const dist = Math.round(Math.hypot(target[0] - state.player.x, target[1] - state.player.y) / 10);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#fdf6e3';
  ctx.strokeStyle = 'rgba(38,32,24,0.8)';
  ctx.lineWidth = 4;
  ctx.textAlign = 'center';
  ctx.strokeText(`${dist} m`, x, y + 34);
  ctx.fillText(`${dist} m`, x, y + 34);
}

function drawHelp(ctx, w, h) {
  ctx.fillStyle = 'rgba(24,20,30,0.62)';
  ctx.fillRect(0, 0, w, h);
  const bw = 620, bh = 520, x = (w - bw) / 2, y = (h - bh) / 2;
  panel(ctx, x, y, bw, bh, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('EMBERVALE', w / 2, y + 56);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#7a5a38';
  ctx.fillText('You are Wren, lantern-keeper. Light every beacon before the festival.', w / 2, y + 84);
  const rows = [
    ['WASD / arrows', 'walk the valley'],
    ['Shift', 'sprint (or boost the roadster)'],
    ['E', 'talk, light, deliver'],
    ['F', 'enter / leave the roadster'],
    ['M', 'big map with the lantern route'],
    ['Mouse click', 'set a waypoint · hold to walk there'],
    ['Wheel', 'zoom'],
    ['T', 'advance time of day'],
    ['Space', 'roadster horn'],
    ['P / R / N', 'pause / restart / sound'],
  ];
  ctx.font = '18px Georgia, serif';
  rows.forEach(([key, what], i) => {
    const yy = y + 132 + i * 34;
    ctx.textAlign = 'right';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(key, x + 238, yy);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = '18px Georgia, serif';
    ctx.fillText(what, x + 262, yy);
  });
  ctx.textAlign = 'center';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#8a7355';
  ctx.fillText('Follow the dashed gold route and the ★ marker. Progress saves in your browser. H to close.', w / 2, y + bh - 28);
}
