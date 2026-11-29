# EMBER CLASH

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/walterhayes1918-lab/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/walterhayes1918-lab/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two fighters meet in a sunset arena: **Kira**, a fast ember swordsman, against **Rook**, a slow stone brawler. Best of 3 rounds, 60 seconds a round. Light and heavy attacks have distinct reach and recovery, blocking reads, meter builds on hits and pays for a projectile special, and every clean hit lands with hitstop, sparks, shake and a damage number.

## Controls

| | Player 1 — Kira | Player 2 — Rook |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Light attack | F — ember slash | , — stone jab |
| Heavy attack | G — flame arc | . — quake slam |
| Special (30 meter) | H — ember bolt | / — stone shot |

P pauses, M mutes. Click **FIGHT!** on the title screen or press Enter to start; click **REMATCH** or press R after a match ends.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no assets to download: the fighters, the stage and every sound are drawn and synthesised in code.

Deterministic screenshot scenes are built in for review: `?shot=midfight`, `?shot=special`, `?shot=knockout` and `?shot=title` freeze the game in one fixed, readable state.

## Files

- `game/src/config.js` — tuning: speeds, damage, ranges, colours
- `game/src/input.js` — keyboard + mouse state, per-player bindings
- `game/src/fighter.js` — fighter state machine, moves table, hitboxes
- `game/src/stage.js` — sunset arena background
- `game/src/effects.js` — sparks, damage numbers, screen shake
- `game/src/audio.js` — WebAudio-synthesised sound effects
- `game/src/render.js` — fighters, HUD, banners, title screen
- `game/src/game.js` — match flow: rounds, timer, KO, winner
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=midfight|special|knockout|title`)
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`

## License

MIT — see `LICENSE`.
