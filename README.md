# Starfall Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/aminmaghfuri/space-exploration-aminmaghfuri/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/aminmaghfuri/space-exploration-aminmaghfuri/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **SSV Lantern** across a seeded star sector. Six sites to
chart — Outpost Kestrel, Cinder, Vell, Ostro, Nyx and Sable — each with its own
resource and anomaly. Fuel and a 240-second mission clock turn every route into
a decision: thrust burns fuel, drifting is free, scanning reveals a site's
secrets, and only docking charts a site — and harvests its Aetherium.

## How to play

- **WASD / arrows** — thrust (Newtonian drift, fuel burns while thrusting)
- **SPACE** — scan the nearest site (reveals its resource and anomaly, but charts nothing)
- **E** — dock at a nearby site (charts the site and harvests its Aetherium, costs 5 seconds)
- **Click a planet** — set it as your target
- **R** — restart the survey

Win by docking at all six sites before your fuel or your clock runs out.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand the game in with the entrypoint (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library. The game is plain static
files — no build step, no network requests, no libraries.
