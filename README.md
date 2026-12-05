[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/CleoGloria/space-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/CleoGloria/space-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# NOVA SURVEY

**Chart a dying star system before it blows — every scan costs fuel, every find pays the next jump.**

A top-down space exploration game for the make.fun bounty
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
4 star systems, 28 planets, 48 sites, 16 discoveries, survey ranks.

## The game

The red giant Veyl is swelling toward its nova. You fly the survey ship *Lantern*
around the Veyl-9 system, scanning planets before the star blows. Every scan costs
fuel; every discovery banks samples and pays fuel back for the next jump. Survey all
7 planets before the nova timer runs out and the survey is ranked — Rookie Surveyor
up to Master Cartographer.

- **Fly:** Arrows / WASD to rotate and thrust, Space to boost, Down / S to brake.
  Thrust and drift are real: the ship keeps its velocity, so routes are planned.
- **Scan:** fly into a planet's scan ring, slow down, press **E**. A scan takes a
  few seconds and must be held in range. Planets pay 30–65 samples; anomalies
  (derelict stations, asteroid fields, comets, ion storms, beacons) pay 20–40.
- **Fuel is the bet:** thrusting and boosting burn fuel; a discovery pays more fuel
  back than its scan cost. Run dry and the emergency reserve still crawls at 30%
  thrust — the ship is never stranded. Park near the star to solar-scoop fuel.
- **Modes:** Survey (nova in 5:00 — a sensible route finishes with time to spare)
  and Free Drift (no timer, no nova).
- **Systems:** Veyl-9 (red giant), Kessar Drift (blue-white star), Marrow Deep
  (orange dwarf), Hollow Reach (white dwarf) — each with 7 named planets and 5
  anomalies, all original.
- **Results:** planets surveyed, anomalies charted, samples, time used, nova time
  left, fuel left, survey rank and feats (Full House, Fuel Miser, Swift Survey,
  Anomaly Hunter, First Light, Hollow Light, Sample Haul).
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
- `game/src/` — one job per file: `config` (tuning + palette), `systems` (the 4
  systems, 28 planets, 20 anomalies, 16 discoveries), `physics` (thrust/drift,
  scan range), `world` (phases, scanning, discoveries, log, results, feats),
  `ai` (autopilot), `render` (canvas, HUD, minimap, screens), `input`
  (keyboard + mouse), `audio` (WebAudio synth), `shots` (screenshot scenes),
  `main` (boot/loop), `random` (seeded RNG).
- `screenshots/` — 4 real renders of the game's own code, 1280×720 JPEG:
  `1-start.jpg` (title + full system map + rules), `2-hero.jpg` (mid-flight:
  ship + planets + samples + discovery log in one frame, staged 6/7 surveyed
  with fuel 44 and nova 02:17), `3-discovery.jpg`
  (DISCOVERY! banner + newly scanned planet lit + thin nova timer),
  `4-results.jpg` (SURVEY COMPLETE, 7/7, samples, time left, rank).
- `shots.json` — the scenes behind the screenshots (`?shot=` + seed).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `LICENSE` — MIT.

## Verify it

From `../work/` (headless Node + Chromium, not shipped):

```
node sim-test.mjs    # full surveys on all 3 systems, free drift, fuel safety, staging
node play-test.mjs   # real keys: start, fly, scan a planet, pause, restart
node shoot.mjs       # re-render the 4 screenshots, byte-deterministic with seed 1
```

See `../BUILD.md` for the build log and verification results.
