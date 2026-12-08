# Neon Tide Pinball

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/jan26-xy/jan26-xy-pinball-game/rank.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/jan26-xy/jan26-xy-pinball-game/reward.svg)](https://make.fun/c/best-pinball-game-20261208-1600)

**Neon Tide** is a deep-sea neon pinball game. You work a glowing reef table:
three pop bumpers, two slingshots, a spinner, a three-target bank, four rollover
lanes spelling TIDE, and two ramps — a cyan one on the left, a magenta one on
the right — that pay 1,000 a run and chain into combos.

## How to play

- **Z / ←** — left flipper, **/ / →** — right flipper (or click the table halves)
- **Hold SPACE** — charge the plunger, **release** — launch the ball
- **P** — pause, **M** — mute, **R** — restart after game over

Bumpers build the score multiplier (up to 5x). Light all four TIDE lanes to
start **multiball** — three balls at once. Clear the three-target bank for a
2,500 bonus. A ball launched just right earns a **skill shot** (2,000) when it
rolls a lane in the first three seconds. The ball saver rescues your first
drain of each ball for 12 seconds after launch.

## Run locally

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files (`game/`) — it also runs offline by opening
`game/index.html` in a desktop browser. No network requests, no external
assets. `?seed=` rebuilds the attract mode (default `7`);
`?shot=start|play|ramp|end` jumps to a screenshot scene. Sound is synthesised
live with WebAudio — no audio files.
