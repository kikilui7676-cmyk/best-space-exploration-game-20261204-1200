# AETHERDRIFT — Survey of the Twelve Worlds

A complete, original space exploration game. Pilot the survey ship **SS Kestrel**
across the Aethermoor Reach: chart **12 worlds** and **3 stations**, mine ore,
trade, upgrade your ship, run missions, and chase one of three endings.

## How to play

Open `game/index.html` in a desktop browser (Chrome). No network, no build step.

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
- **3 endings**: Grand Cartographer (survey all 12), Relic Hunter (5 relics),
  Drift Tycoon (10,000 credits)
- **Hazards**: asteroid belts, solar flares, pirate drones, the gravity well of The Maw
- **Discovery log**: every world, relic and event is recorded

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` via
`vendor/makefun-game.ts` from the competition kit.

Entry for the make.fun competition `best-space-exploration-game-20261204-1200`.
