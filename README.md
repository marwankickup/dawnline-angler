# Dawnline Angler — 24 species, 4 spots, 15 gear items, 12 medals

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/marwankickup/dawnline-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/marwankickup/dawnline-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original, complete fishing game built for the make.fun [best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200). It runs offline in a desktop browser from static files — no network requests, no libraries, every sound synthesized with WebAudio and every fish drawn procedurally on canvas.

## What's in the game

- **24 fish species** across 5 rarity tiers (Common → Legendary), each with its own size range, fight strength, colors, pattern and body shape — from the 40-gram Sunbleak Minnow to the 40 kg Dawn Leviathan.
- **4 fishing spots** that unlock as you earn: Willow Pond, Reed River, Mirror Lake and Ember Pier, each with its own scenery, species and bite rate.
- **15 gear items**: 5 rods (raise the tension ceiling and reel speed), 4 lines (survive longer over-tension), 6 baits (faster bites, rarer fish, species affinities).
- **12 medals** for catches, species milestones, heavy fish, streaks and golden-hour legends.
- **Dawn-to-dusk days** (06:00–19:00) with a moving sun, changing weather (sunny, cloudy, rainy, windy), dawn/dusk species windows and a golden-hour rare-fish bonus. Every day ends with a summary of what the day was worth.
- **A tension fight that must be read, not mashed**: fish telegraph surges, leap out of the water, pull left or right, tire and recover. Reel too hard and the line snaps; ease off at the wrong moment and it runs.
- **A species log** with best weights and completion %, a creel you sell at the tackle shop, streak bonuses, and progress saved in the browser.

## How to play

1. **Cast** — hold Space or the mouse button to charge the power meter, release to throw the bobber.
2. **Read the water** — a fish shadow swims to your bobber and nibbles. Strike with Space or a click the instant the bobber dips hard — too early and it bolts.
3. **Fight** — hold Space to reel. Keep the tension needle out of the red zone, steer with A/D (or ←/→) toward the fish's pull, release to cool the line during surges, and haul it in when it tires.
4. **Grow** — land fish to fill the creel, sell them at the shop (S), upgrade gear, unlock new spots (1–4), and complete the species log (L).

### Controls

| Input | Action |
| --- | --- |
| Space / mouse hold | Charge cast, release to throw; hold to reel |
| Space / click | Strike on the bite; confirm |
| A / D or ← / → | Steer against the fish's pull |
| 1–4 | Travel to a spot (or unlock it) |
| L | Species log + medals |
| S | Tackle shop (sell, buy, equip) |
| H | Help |
| P | Pause |
| M | Mute |

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in a desktop browser. Or simply open `game/index.html` directly — the game makes no network requests.

To hand the entry in (copies `game/` and `screenshots/` to the output directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/data.js` — all content: 24 species, 4 spots, 15 gear items, 12 medals, weather
- `game/src/world.js` — rules and state: casting, bites, the tension fight, days, shop, log, saving
- `game/src/render.js` — all drawing: sky/water by time of day, spot scenes, procedural fish, HUD, panels
- `game/src/audio.js` — procedural WebAudio sounds (cast, plop, reel clicks, splashes, jingles, ambience)
- `game/src/main.js` — input, the frame loop, sound wiring, `?shot=` screenshot staging scenes
- `main.ts` — the make.fun hand-in program; `vendor/makefun-game.ts` is the kit library, unchanged
- `screenshots/` — four real renders of the game (cover first)

## License

MIT — see [LICENSE](LICENSE).
