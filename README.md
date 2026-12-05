[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/CleoGloria/space-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/CleoGloria/space-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# NOVA SURVEY

**Chart a dying star system before it blows — every scan costs fuel, every find pays the next jump.**

A top-down space exploration game for the make.fun bounty
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
6 star systems, 42 planets, 72 sites, 24 discoveries, survey ranks.

## The game

The red giant Veyl is swelling toward its nova. You fly the survey ship *Lantern*
around the Veyl-9 system, scanning planets before the star blows. Every scan costs
fuel; every discovery banks samples and pays fuel back for the next jump. Survey all
7 planets before the nova timer runs out and the survey is ranked — Rookie Surveyor
up to Master Cartographer.

- **Fly:** Arrows / WASD to rotate and thrust, Space to boost, Down / S to brake.
  Thrust and drift are real: the ship keeps its velocity, so routes are planned.
- **Route:** every leg is flown BURN or SLINGSHOT — press **Q** or click the
  ROUTE card. BURN is 1.5× thrust for 1.4× fuel drain (fast, thirsty); SLINGSHOT
  is 0.65× thrust for 0.4× drain (slow, thrifty). Burn spends fuel, slingshot
  spends nova time — the choice is the game's central decision.
- **Scan:** fly into a planet's scan ring, slow down, press **E**. A scan takes a
  few seconds and must be held in range. Planets pay 30–65 samples; anomalies
  (derelict stations, asteroid fields, comets, ion storms, beacons) pay 20–40.
- **Fuel is the bet:** thrusting and boosting burn fuel; a discovery pays more fuel
  back than its scan cost. Run dry and the emergency reserve still crawls at 30%
  thrust — the ship is never stranded. Park near the star to solar-scoop fuel.
- **Modes:** Survey (nova in 5:00 — a sensible route finishes with time to spare)
  and Free Drift (no timer, no nova).
- **Systems:** Veyl-9 (red giant), Kessar Drift (blue-white star), Marrow Deep
  (orange dwarf), Hollow Reach (white dwarf), Cinderfall (ember dwarf), Vesper
  Deep (pulsar) — each with 7 named planets and 5 anomalies, all original.
  Each system has one giant ringed planet anchoring the map. The title screen
  shows which systems are charted and which are still uncharted; the results
  screen shows the same strip.
- **Results:** planets surveyed, anomalies charted, samples, time used, nova time
  left, fuel left, survey rank and feats (Full House, Fuel Miser, Swift Survey,
  Anomaly Hunter, First Light, Hollow Light, Cinderlight, Vesper Light,
  Slingshot Saver, Sample Haul).
- **Sound:** WebAudio synth — thruster hum, scan sweep, discovery chime, nova
  warning, finish fanfare. M mutes. No audio files, no network requests at all.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```
node serve.ts   # from the repo root, serves http://localhost:8080
```

## Files

- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `game/index.html` — the page and canvas.
- `game/src/` — one job per file: `config` (tuning + palette + route), `systems` (the 6
  systems, 42 planets, 30 anomalies, 24 discoveries), `physics` (thrust/drift,
  scan range, route multipliers), `world` (phases, scanning, discoveries, log,
  results, feats, route mode), `ai` (autopilot, picks the route per leg),
  `render` (canvas, HUD, route card, minimap, screens, progression strip),
  `input` (keyboard + mouse), `audio` (WebAudio synth), `shots` (screenshot scenes),
  `main` (boot/loop), `random` (seeded RNG).
- `screenshots/` — 4 real renders of the game's own code, 1280×720 JPEG:
  `1-start.jpg` (title + full system map + rules + six system cards),
  `2-hero.jpg` (mid-flight: ship + planets + samples + discovery log + ROUTE
  card in one frame, staged 6/7 surveyed with fuel 43 and nova 02:17),
  `3-discovery.jpg`
  (DISCOVERY! banner + newly scanned planet lit + thin nova timer),
  `4-results.jpg` (SURVEY COMPLETE, 7/7, samples, time left, rank).
- `shots.json` — the scenes behind the screenshots (`?shot=` + seed).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `LICENSE` — MIT.

## Verify it

From `../work/` (headless Node + Chromium, not shipped):

```
node sim-test.mjs    # full surveys on all 6 systems, free drift, fuel safety, staging, route
node play-test.mjs   # real keys: start, fly, scan a planet, pause, restart
node shoot.mjs       # re-render the 4 screenshots, byte-deterministic with seed 1
```

See `../BUILD.md` for the build log and verification results.
