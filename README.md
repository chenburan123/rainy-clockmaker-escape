[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/chenburan123/rainy-clockmaker-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/chenburan123/rainy-clockmaker-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

# The Rainy Clockmaker

A one-room escape game for the make.fun bounty "Make the best escape room game".

You are locked in a clockmaker's shop on a rainy night. One room, three locks,
and a clue hidden in plain sight:

1. Something gold glints behind the stopped pendulum.
2. A magnifier reads what bare eyes cannot, and three dials turn.
3. The door wants its heart back — and a number made of a circled day
   and the minute time stopped.

## Play

Open `game/index.html` in a desktop browser. No build step, no network:
every file it loads lives under `game/`. Mouse and keyboard both work
(Tab through the room, Esc closes a close-up, digits type on the keypad).
Sound is synthesized in the browser; the rain starts on your first click.

## Layout

- `game/index.html` — the room itself, one hand-drawn SVG frame
- `game/styles.css` — lamplight, rain, panels, inventory bar
- `game/src/state.js` — the three-lock puzzle chain, pure and testable
- `game/src/main.js` — hotspots, close-up panels, inventory wiring
- `game/src/audio.js` — synthesized rain, ticks, clunks and chimes
- `screenshots/` — real renders of the game, cover first
- `main.ts` — Node 22 hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
  (the make.fun kit file, copied unchanged)

Run the hand-in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
