# EMBERVALE — The Lantern Road

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ranstar04/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ranstar04/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world adventure in one static page. You are Wren, the new
lantern-keeper of Embervale: a hand-drawn valley of six districts — Lantern
Town, Pinewood, the Crystal Peaks, the Ember Dunes, Sunpetal Farms and
Gullharbor — joined by a ring road and cross-country trails.

Walk it on foot or take the roadster. Follow the dashed lantern route on the
minimap, open the big map with **M**, talk to the townsfolk, and work through
a chain of tasks: carry lamp oil to the Sunspire Lighthouse, gather ember
shards in the dunes, run the checkpoint route, light the valley beacons, and
bring the valley home before dark. The valley keeps its own time — dawn,
noon, dusk and a lantern-lit night — with weather, fireflies, birds and
procedural sound.

## Play

Serve the folder and open the game (no build step, no network requests):

```
node serve.ts
# then open http://localhost:8080
```

Controls: **WASD / arrows** move · **Shift** sprint · **E** talk / interact ·
**F** enter or leave the roadster · **M** big map · **mouse click** set a
waypoint (or walk toward it) · **wheel** zoom · **T** advance time of day ·
**R** restart · **P** pause · **H** help.

Progress (position, task, shards, coins) saves in your browser.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source map

- `game/src/world-data.js` — districts, landmarks, roads, props, townsfolk
- `game/src/terrain-render.js` — ground, water, roads, buildings, landmarks
- `game/src/actors.js` — Wren, the roadster, townsfolk, movement and collision
- `game/src/quests.js` — the task chain, route and rewards
- `game/src/hud-map.js` — HUD, minimap, big map, task card
- `game/src/effects.js` — day/night, weather, particles, birds
- `game/src/audio.js` — procedural WebAudio sound
- `game/src/input.js` — keyboard and mouse
- `game/src/main.js` — boot, game state, loop, screenshot scenes

MIT licensed. All art is drawn in code; all sound is synthesized.
