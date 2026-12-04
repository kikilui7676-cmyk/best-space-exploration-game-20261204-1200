# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kikilui7676-cmyk/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kikilui7676-cmyk/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**AETHERDRIFT — Survey of the Twelve Worlds** is a complete, original space exploration game. Pilot the survey ship **SS Kestrel** across the Aethermoor Reach: chart **12 worlds** and **3 stations**, mine ore, trade, upgrade your ship, run missions, and chase one of three endings.

## Run it

```sh
open game/index.html
```

Open `game/index.html` in a desktop browser (Chrome recommended). No network, no build step, no install. On Linux/Windows, double-click the file or serve the folder with any static server.

## How to play

- **WASD / Arrow keys** — thrust the ship (burns fuel)
- **Mouse click** — set an autopilot course, or fire the laser at pirates
- **E** — land on a nearby world / dock at a station / launch from a surface
- **Q** — scan a nearby world (survey it, gain Data)
- **Space** (on a surface) — drill ore nodes with the rover
- **M** — mission list, **L** — discovery log, **P** — pause, **S** — sound on/off

## Systems

- **12 worlds**, each with its own resources, hazard and discovery text
- **Economy**: Ferrite, Cryonite, Aurum, Helion-3, Bio-samples, Relics, Data, Credits
- **6 ship upgrade tracks** (Engine, Fuel Tank, Drill, Shield, Scanner, Cargo), 3 levels each
- **10 missions** with a mission board at Relay Kestrel
- **3 endings**: Grand Cartographer (survey all 12 worlds), Relic Hunter (recover 5 relics),
  Drift Tycoon (amass 10,000 credits) — each ending is checked live as you play
- **Hazards**: drifting asteroid belts, solar flares, pirate drones, and the gravity well of The Maw, the Reach's collapsed star
- **Discovery log**: every world surveyed, relic found and event survived is recorded for the cartographer's archive

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` via
`vendor/makefun-game.ts` from the competition kit.

Entry for the make.fun competition [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

---

<sub>Entered on [make.fun](https://make.fun/?ref=0t0z75sa&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
