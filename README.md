# Windward Post — No Engine, Just Thermals

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Hana7799/makefun-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Hana7799/makefun-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A mail-gliding flight game with one twist: **there is no engine**. Altitude
is currency, thermals are income, diving buys speed, and banking hard inside
a thermal is how you climb. Deliver the post across a bright archipelago,
thread the numbered rings, outrun nine rival pilots, detour round named
storm fronts, and grease the landing on the target runway — low, slow,
aligned with its heading.

- **24 islands** (harbours, volcanoes, rookeries, a lighthouse) and
  **36 mail routes** in 3 chapters, each with cargo, rings and weather.
- **8 gliders** from Paper Kite to The Postmaster, **18 upgrades**
  (canvas, spars, ring-sight, cargo pods, ribs, tail fins).
- **12 named weather fronts** with real wind drift, **9 rival pilots**
  racing every leg, **12 harbour events**, daily seeded archipelago,
  meta best-score/campaigns in localStorage.
- Bright golden-hour chase view: one hero glider banked over the
  archipelago, rival gliders racing in-scene, a glowing ring chain,
  a golden thermal shaft, named storm walls at the frame edge, and a
  three-chip HUD (route, score/race, one instrument bar) that stays
  out of the frame.
- WebAudio wind/vario/chimes, keyboard (←→↑↓/WASD, SPACE flare, M chart,
  H help, P pause) + mouse + touch. No build step, no network, no assets:
  plain ES modules under `game/`, simulation in `game/src/engine.js`
  (pure, headless-playtested by an autopilot bot: 94% of 561 attempted
  legs landed, median leg 63 s, 13 of 24 bot campaigns won outright).

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or any static server over game/
```

Hand-in program (copies `game/` + `screenshots/` to `/output`, writes dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged from real seeded game states
(`?shot=cover|title|delivered|hangar`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
