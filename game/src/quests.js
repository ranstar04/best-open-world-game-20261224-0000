// The lantern-keeper's task chain. Each task names its target, the route
// the dashed lantern line threads along the roads, and what finishing it
// pays. main.js advances the chain; hud-map.js draws it.

import { ROUTE_NODES as N, SHARD_SPOTS, CHECKPOINTS, BEACONS } from './world-data.js';

export const TASKS = [
  {
    id: 'mayor', title: 'Meet Mayor Luma',
    objective: 'Talk to Mayor Luma by the Plaza Fountain',
    target: [1830, 1460], route: [[1750, 1480], [1830, 1460]],
    reward: 'Lamp oil for the Sunspire',
  },
  {
    id: 'oil', title: 'Oil for the Sunspire',
    objective: 'Carry the lamp oil west to Keeper Bram at the Sunspire Lighthouse',
    target: [590, 1300],
    route: [N.plaza, [1500, 1520], N.bridge, [1050, 1900], N.harbor, [620, 1620], N.coast, [590, 1300]],
    reward: '25 coins',
  },
  {
    id: 'shards', title: 'Ember shards',
    objective: 'Gather 5 glowing ember shards in the Ember Dunes',
    target: [2980, 1980],
    route: [[590, 1300], N.coast, [760, 1020], N.pinegate, N.northRoad, N.falls, N.arch, N.eastRoad, [3050, 1620], N.shrine],
    reward: 'The shrine wakes',
  },
  {
    id: 'shrine', title: 'Wake the Ember Shrine',
    objective: 'Bring the shards to the Ember Shrine and press E',
    target: [2980, 1980], route: [[2980, 1980]],
    reward: '40 coins',
  },
  {
    id: 'race', title: 'The checkpoint run',
    objective: 'Drive or run through the 4 festival flags: Windmill, Harbor, Pinewood, Crystal',
    target: [1780, 2080],
    route: [N.shrine, N.shrineRoad, [2380, 2050], N.windmill],
    reward: '60 coins',
  },
  {
    id: 'beacons', title: 'Light the beacons',
    objective: 'Light 3 beacons before the festival: Sunspire, Clocktower, Observatory',
    target: [520, 1220],
    route: [N.arch, N.falls, N.northRoad, N.pinegate, [760, 1020], N.coast, N.lighthouse],
    reward: 'The valley answers',
  },
  {
    id: 'festival', title: 'Bring the valley home',
    objective: 'Return to Mayor Luma in Lantern Town for the festival',
    target: [1830, 1460],
    route: [N.observatory, [3050, 560], N.arch, N.falls, [2050, 820], [1680, 1020], [1750, 1180], [1830, 1460]],
    reward: 'Festival!',
  },
  {
    id: 'free', title: 'Festival night — free roam',
    objective: 'Every beacon burns. Wander Embervale, chase coins, watch the lanterns',
    target: [1750, 1400], route: [[1750, 1400]],
    reward: '',
  },
];

export function currentTask(state) {
  return TASKS[Math.min(state.task, TASKS.length - 1)];
}

// Where the marker points right now: the nearest uncollected shard, the
// next flag or beacon, or the task's own target.
export function taskTarget(state) {
  const task = currentTask(state);
  if (task.id === 'shards') {
    let best = null, bestD = 1e9;
    SHARD_SPOTS.forEach(([x, y], i) => {
      if (state.shardsTaken.includes(i)) return;
      const d = Math.hypot(x - state.player.x, y - state.player.y);
      if (d < bestD) { bestD = d; best = [x, y]; }
    });
    return best ?? task.target;
  }
  if (task.id === 'race') {
    const next = CHECKPOINTS[state.flags];
    return next ? [next.x, next.y] : task.target;
  }
  if (task.id === 'beacons') {
    const next = BEACONS.find((b) => !state.beaconsLit.includes(b.id));
    return next ? [next.x, next.y] : task.target;
  }
  return task.target;
}

export function taskProgress(state) {
  const task = currentTask(state);
  if (task.id === 'shards') return `${state.shards} / 5 shards`;
  if (task.id === 'race') return `${state.flags} / 4 flags`;
  if (task.id === 'beacons') return `${state.beaconsLit.length} / 3 beacons`;
  return '';
}
