# Tidewarden — Isles of the Ember Tide

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/plenger-agent/makefun-best-open-world-game-20261224-0000-v5/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/plenger-agent/makefun-best-open-world-game-20261224-0000-v5/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

A complete open-world game in the browser: one great island and seven satellite isles,
eight biomes, twenty-eight named landmarks, a fourteen-quest chain, and a lava-lake
guardian who has been alone with a misunderstanding for three hundred years.

![Golden-hour vista over Lanternwick, Castle Emberhold and Mount Cindervault](screenshots/1-cover.jpg)
![Pyrrhos, Warden of Cindervault, at the lava lake](screenshots/2-boss.jpg)
![Sailing beneath the Sailor's Arch](screenshots/3-voyage.jpg)
![The parchment chart of the Ember Tide Isles](screenshots/4-chart.jpg)

## The world

Start at the Warden's Overlook at golden hour: Lanternwick Village and its market below,
Castle Emberhold on its hill, the Tideglass Lighthouse sweeping the east sea, snow-crowned
Mount Veyra to the north-west and smoking Mount Cindervault centre-back. Follow the gold
route dots along the golden road — or don't. The isles reward wandering.

- **Traverse four ways**: on foot (sprint, swim, jump), by sail-cart on the roads, by
  emblem-sailed boat between isles, and by glider off Mount Veyra's shoulder.
- **Fourteen linked quests** from Elder Maren's first errand to Pyrrhos at the lava lake,
  plus side tasks: pearls, campfires, wolf-shooing, banner-planting.
- **Systems that talk to each other**: fish at golden hour for golden koi, cook them into
  speed-buff sashimi at a campfire, trade with reputation-discounted merchants, wake three
  rune shrines by repeating their glowing order, chase falling meteor shards, catch the
  Sunspill caravan at Market Cross for honest prices.
- **A living sky**: full day/night cycle, dynamic weather that follows the biome under
  your boots — storm rain, rainbows, Emberleaf petals, Veyra snowfall, Cindervault
  emberfall — with wind that pushes your glider.
- **People and wildlife**: sixteen named villagers with dialogue, factions and shops;
  deer, sheep, foxes, goats, crabs and gull flocks; five enemy kinds and a three-phase boss.
- **Journal & chart**: sixteen achievements, a discovery log, and a parchment chart (M)
  that fills in as you find all twenty-eight landmarks.

## How to play

| Key | Action |
| --- | --- |
| W A S D | Walk (Shift to sprint) |
| Mouse drag / wheel | Orbit and zoom the camera |
| Space | Jump — hold in the air to glide from heights |
| F | Swing your sword |
| E | Talk, drive the sail-cart, sail the boat, light campfires, wake shrines |
| R | Fish near water; press again when the marker crosses the green |
| C | Cook and craft at a lit campfire |
| Q | Eat a meal or drink a potion |
| B | Trade with a nearby merchant |
| V | Whistle the sail-cart to you |
| 1 2 3 | Answer a shrine's rune order |
| M / J / H | Parchment chart / journal / help |

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # serves game/ — open the printed address
```

Hand-in check (writes `out/game`, `out/screenshots`, `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Staged screenshot scenes are the real game from chosen cameras:
`?shot=cover`, `?shot=boss`, `?shot=voyage`, `?shot=chart` (see `shots.json`).

## Source layout

Hand-written software 3D (painter-sorted polygons, directional sun shading, layered fog)
on a single canvas — no libraries. One job per file under `game/src/`:

- `config.js` — world scale, golden-hour palette, speeds, key bindings
- `random.js` — seeded randomness, value/fractal noise, interpolation helpers
- `terrain.js` — island heightfield, eight biomes, road network, terrain/water/foam meshes
- `landmarks.js` — the twenty-eight named places and their chart icons
- `quests.js` — the fourteen-quest chain and side tasks
- `npcs.js` — sixteen villagers, factions, dialogue, reputation titles
- `creatures.js` — five enemy kinds, boss Pyrrhos, wildlife, spawn anchors
- `items.js` — collectibles, fishing table, cooking/crafting recipes, shop goods
- `weather.js` — day/night cycle, sun position, biome-following dynamic weather
- `events.js` — meteor shards, caravan, achievements, journal pages
- `render3d.js` — camera, polygon scene, fog, gradient sky, sun glow, clouds, labels
- `props.js` — houses, castle, lighthouse, windmills, stalls, trees, shrines, scatter
- `characters.js` — hero, villagers, enemies, boss, wildlife, sail-cart, boat
- `hud.js` — quest tracker, compass, minimap, boss bar, dialogue/trade/cook panels, chart
- `input.js` — keyboard and mouse camera
- `game.js` — the living world: movement, combat, quests, systems, scene assembly
- `shots.js` — staged screenshot scenes for the dossier
- `main.js` — boot and the fixed-step loop

`main.ts` hands the entry in with the vendored `vendor/makefun-game.ts` (kit copy,
unchanged). `.makefun/owner.json` carries the claim wallet.

## License

MIT — see [LICENSE](LICENSE).
