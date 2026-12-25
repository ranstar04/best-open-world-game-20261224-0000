// Embervale's geography: one valley, six districts, a ring road and the
// landmarks the lantern route visits. Everything is placed by hand here;
// scatter props are grown from a seeded generator so the valley is the
// same on every visit.

export const WORLD = { w: 3600, h: 2600 };

export const DISTRICTS = [
  { id: 'town',    name: 'Lantern Town',   x: 1750, y: 1320, rx: 620, ry: 470, ground: '#7fae56', tint: '#8fbc62' },
  { id: 'pine',    name: 'Pinewood',       x: 880,  y: 620,  rx: 720, ry: 520, ground: '#4e7d46', tint: '#5d8c50' },
  { id: 'peaks',   name: 'Crystal Peaks',  x: 2920, y: 560,  rx: 700, ry: 520, ground: '#b9c9d6', tint: '#cbd9e4' },
  { id: 'dunes',   name: 'Ember Dunes',    x: 2980, y: 1980, rx: 720, ry: 540, ground: '#dcb06a', tint: '#e8c07c' },
  { id: 'farms',   name: 'Sunpetal Farms', x: 1780, y: 2180, rx: 760, ry: 430, ground: '#93b653', tint: '#a5c463' },
  { id: 'harbor',  name: 'Gullharbor',     x: 760,  y: 2080, rx: 620, ry: 470, ground: '#c9b183', tint: '#d6bf92' },
];

export const LANDMARKS = [
  { id: 'clocktower', name: 'Clocktower',        kind: 'clocktower', x: 1750, y: 1180, district: 'town' },
  { id: 'market',     name: 'Lantern Market',    kind: 'market',     x: 1980, y: 1420, district: 'town' },
  { id: 'fountain',   name: 'Plaza Fountain',    kind: 'fountain',   x: 1750, y: 1400, district: 'town' },
  { id: 'lighthouse', name: 'Sunspire Lighthouse', kind: 'lighthouse', x: 520, y: 1220, district: 'harbor' },
  { id: 'crane',      name: 'Harbor Crane',      kind: 'crane',      x: 760,  y: 2020, district: 'harbor' },
  { id: 'windmill',   name: 'Sunpetal Windmill', kind: 'windmill',   x: 1780, y: 2080, district: 'farms' },
  { id: 'shrine',     name: 'Ember Shrine',      kind: 'shrine',     x: 2980, y: 1980, district: 'dunes' },
  { id: 'arch',       name: 'Crystal Arch',      kind: 'arch',       x: 2920, y: 700,  district: 'peaks' },
  { id: 'observatory', name: 'Star Observatory', kind: 'observatory', x: 3180, y: 430, district: 'peaks' },
  { id: 'pinegate',   name: 'Pinewood Gate',     kind: 'gate',       x: 980,  y: 760,  district: 'pine' },
  { id: 'falls',      name: 'Mirrormere Falls',  kind: 'falls',      x: 2380, y: 820,  district: 'peaks' },
  { id: 'bridge',     name: 'Lantern Bridge',    kind: 'bridge',     x: 1280, y: 1720, district: 'town' },
];

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

// The ring road and its spurs, as polylines in world coordinates.
export const ROADS = [
  // ring: harbor -> town -> farms -> dunes -> peaks -> pinewood -> harbor
  [[760, 2020], [1050, 1900], [1280, 1720], [1500, 1520], [1750, 1400], [2050, 1500],
   [2280, 1780], [2380, 2050], [2680, 2020], [2980, 1980], [3050, 1620], [2980, 1220],
   [2920, 860], [2920, 700], [2620, 720], [2380, 820], [2050, 820], [1680, 760],
   [1280, 720], [980, 760], [760, 1020], [620, 1220], [620, 1620], [760, 2020]],
  // lighthouse spur
  [[620, 1220], [520, 1220]],
  // windmill spur
  [[2050, 1500], [1960, 1820], [1780, 2080], [1620, 2260]],
  // observatory spur
  [[2920, 700], [3050, 560], [3180, 430]],
  // market lane
  [[1750, 1400], [1980, 1420], [2140, 1380]],
];

// Named waypoints the lantern route threads through, in road order.
export const ROUTE_NODES = {
  harbor: [760, 2020], bridge: [1280, 1720], plaza: [1750, 1400],
  farms: [2280, 1780], shrineRoad: [2680, 2020], shrine: [2980, 1980],
  eastRoad: [2980, 1220], arch: [2920, 700], falls: [2380, 820],
  northRoad: [1680, 760], pinegate: [980, 760], coast: [620, 1220],
  lighthouse: [520, 1220], windmill: [1780, 2080], observatory: [3180, 430],
};

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function distToRoads(x, y) {
  let best = 1e9;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < best) best = d;
    }
  }
  return best;
}

export function districtAt(x, y) {
  if (x < 700) return DISTRICTS.find((d) => d.id === 'harbor');
  let best = null, bestScore = 1e9;
  for (const d of DISTRICTS) {
    const score = ((x - d.x) / d.rx) ** 2 + ((y - d.y) / d.ry) ** 2;
    if (score < bestScore) { bestScore = score; best = d; }
  }
  return best;
}

const HOUSE_COLORS = [
  ['#f3e2c2', '#b5533c'], ['#f7ead0', '#7d5ba6'], ['#e8f0e2', '#3f7d6b'],
  ['#fde8d7', '#c96f2e'], ['#e6ecfa', '#46598c'], ['#f9e3e3', '#9c4665'],
  ['#fff3cf', '#a67c2e'], ['#e2f2ee', '#2e6f79'],
];

function makeBuildings(rand) {
  const buildings = [];
  const clusters = [
    { x: 1750, y: 1320, r: 430, n: 34, w: [64, 110], h: [52, 86] },   // town
    { x: 800, y: 2080, r: 330, n: 16, w: [58, 96], h: [48, 76] },     // harbor
    { x: 1780, y: 2180, r: 420, n: 12, w: [70, 120], h: [52, 80] },   // farmhouses & barns
    { x: 980, y: 700, r: 300, n: 8, w: [54, 84], h: [46, 68] },       // pine cabins
    { x: 2980, y: 1900, r: 330, n: 7, w: [56, 88], h: [46, 66] },     // dune dwellings
  ];
  for (const c of clusters) {
    let placed = 0, guard = 0;
    while (placed < c.n && guard++ < 400) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * c.r;
      const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * 0.78;
      if (distToRoads(x, y) < 78) continue;
      if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 130)) continue;
      if (buildings.some((b) => Math.hypot(b.x - x, b.y - y) < 104)) continue;
      const [wall, roof] = HOUSE_COLORS[Math.floor(rand() * HOUSE_COLORS.length)];
      buildings.push({
        x, y,
        w: c.w[0] + rand() * (c.w[1] - c.w[0]),
        h: c.h[0] + rand() * (c.h[1] - c.h[0]),
        wall, roof, seed: rand(),
      });
      placed++;
    }
  }
  return buildings;
}

function makeScatter(rand) {
  const trees = [], rocks = [], flowers = [], lanterns = [], crystals = [], cacti = [];
  for (let i = 0; i < 900; i++) {
    const x = 120 + rand() * (WORLD.w - 240), y = 120 + rand() * (WORLD.h - 240);
    if (x < 430) continue; // the sea
    const d = districtAt(x, y).id;
    if (distToRoads(x, y) < 52) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 90)) continue;
    const roll = rand();
    if (d === 'pine' && roll < 0.86) trees.push({ x, y, s: 0.9 + rand() * 0.9, pine: true, seed: rand() });
    else if ((d === 'town' || d === 'farms' || d === 'harbor') && roll < 0.5) trees.push({ x, y, s: 0.8 + rand() * 0.8, pine: false, seed: rand() });
    else if (d === 'peaks' && roll < 0.42) crystals.push({ x, y, s: 0.7 + rand() * 1.1, seed: rand() });
    else if (d === 'peaks' && roll < 0.72) trees.push({ x, y, s: 0.8 + rand() * 0.7, pine: true, snowy: true, seed: rand() });
    else if (d === 'dunes' && roll < 0.4) cacti.push({ x, y, s: 0.8 + rand() * 0.8, seed: rand() });
    else if (roll < 0.62) rocks.push({ x, y, s: 0.6 + rand() * 1.2, seed: rand() });
    else if (roll < 0.9 && d !== 'dunes' && d !== 'peaks') flowers.push({ x, y, seed: rand() });
  }
  // Lanterns line the ring road: the lantern road itself.
  const ring = ROADS[0];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[i + 1];
    const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 190);
    for (let k = 1; k <= steps; k++) {
      const t = k / (steps + 1);
      const side = (i + k) % 2 === 0 ? 1 : -1;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      lanterns.push({ x: ax + (bx - ax) * t + nx * 44 * side, y: ay + (by - ay) * t + ny * 44 * side });
    }
  }
  return { trees, rocks, flowers, lanterns, crystals, cacti };
}

export const TOWNSFOLK = [
  { id: 'mayor',   name: 'Mayor Luma',    x: 1830, y: 1460, color: '#7d5ba6', hat: '#f2c14e', home: [1830, 1460],
    lines: ['Wren! Just the lantern-keeper I hoped for.', 'The valley festival is tonight, and every beacon must burn.', 'Start with lamp oil for the Sunspire — Keeper Bram is waiting.'] },
  { id: 'bram',    name: 'Keeper Bram',   x: 590,  y: 1300, color: '#2e6f79', hat: '#e8e3d5', home: [590, 1300],
    lines: ['Mind the gulls, they steal hats and secrets alike.', 'Oil! Now the Sunspire can sweep the whole bay again.', 'Ember shards, eh? The dunes keep them warm for you.'] },
  { id: 'saffron', name: 'Saffron',       x: 1980, y: 1500, color: '#c96f2e', hat: '#b5533c', home: [1980, 1500],
    lines: ['Fresh sunpetal buns! Festival prices, almost honest.', 'Take the roadster if your feet complain. F to hop in.'] },
  { id: 'moss',    name: 'Old Moss',      x: 1010, y: 830,  color: '#3f7d6b', hat: '#5d8c50', home: [1010, 830],
    lines: ['Pinewood remembers every footstep. Walk soft.', 'Rain smells of resin here. Best smell in the valley.'] },
  { id: 'vera',    name: 'Vera the Star-Reader', x: 3120, y: 520, color: '#46598c', hat: '#2b3350', home: [3120, 520],
    lines: ['The observatory beacon sleeps. Wake it before dark.', 'Tonight the lanterns will answer the stars.'] },
  { id: 'dune',    name: 'Pip of the Dunes', x: 2900, y: 2060, color: '#a67c2e', hat: '#f3e2c2', home: [2900, 2060],
    lines: ['Shards glow where the sand hums. Listen with your eyes.', 'The shrine likes a full handful — five, no fewer.'] },
  { id: 'ferry',   name: 'Ferry Ana',     x: 820,  y: 2130, color: '#9c4665', hat: '#f7ead0', home: [820, 2130],
    lines: ['No ferry today — the festival keeps everyone home.', 'The crane lifts crates and, once, a very surprised mayor.'] },
  { id: 'miller',  name: 'Miller June',   x: 1860, y: 2160, color: '#93b653', hat: '#f2c14e', home: [1860, 2160],
    lines: ['Windmill turns, flour falls, festival buns rise.', 'Mind the checkpoint flags — race you to the arch!'] },
];

export const SHARD_SPOTS = [
  [2780, 1780], [3120, 1760], [3220, 2080], [2820, 2220], [3060, 2260], [2680, 1960],
];

export const COIN_SPOTS = [
  [1500, 1520], [2050, 1500], [2280, 1780], [3050, 1620], [2620, 720], [1680, 760],
  [760, 1020], [620, 1620], [1050, 1900], [2380, 2050], [1960, 1820], [1280, 720],
  [2980, 1220], [2140, 1380], [1620, 2260], [3050, 560],
];

export const CHECKPOINTS = [
  { id: 'windmill', label: 'Windmill flag', x: 1780, y: 2080 },
  { id: 'crane', label: 'Harbor flag', x: 760, y: 2020 },
  { id: 'pinegate', label: 'Pinewood flag', x: 980, y: 760 },
  { id: 'arch', label: 'Crystal flag', x: 2920, y: 700 },
];

export const BEACONS = [
  { id: 'lighthouse', label: 'Sunspire beacon', x: 520, y: 1220 },
  { id: 'clocktower', label: 'Clocktower beacon', x: 1750, y: 1180 },
  { id: 'observatory', label: 'Observatory beacon', x: 3180, y: 430 },
];

export function buildWorld() {
  const rand = seeded(20261224);
  const scatter = makeScatter(rand);
  return {
    buildings: makeBuildings(rand),
    ...scatter,
  };
}
