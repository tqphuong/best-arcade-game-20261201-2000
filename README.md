[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/tqphuong/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/tqphuong/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# VOIDBLOOM

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000). Fly a seed-ship through a neon void garden, harvest star-petals, and dodge the thorn comets — or dash straight through them to shatter them for bonus points.

[Play on make.fun](https://make.fun/r/3ccwy03x)

## How to play

- **Fly:** WASD / arrow keys, or hold the mouse button and steer toward the pointer.
- **Dash:** Space (or Shift) — a burst of speed that makes you invulnerable and shatters any thorn you pass through. 1.5 s cooldown.
- **Harvest:** fly into star-petals. Each petal in a quick streak raises your combo (up to x8) and multiplies the points. A rare golden bloom is worth five petals.
- **Survive:** thorn comets drift in from the edges. Touch one and you lose a life. Brush past one closely for a near-miss bonus. Splinter thorns (wave 3+) burst into two fast minis when shattered; stalker thorns (wave 4+) bend toward you.
- **Waves:** harvest the petals each wave asks for to clear it and earn a wave bonus. Every wave brings faster, thicker thorns.
- **P** pause, **M** mute, **R** restart after game over, **Enter** / click to start.

Score runs across the top, lives (hearts) sit in the top-left corner, the wave and harvest progress in the top-right, and the game-over screen shows your final score, best score, wave reached and harvest stats.

## Run it

Static files only — no build step, no network. Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
```

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot, fixed-step loop, screens
- `game/src/world.js` — simulation: ship, petals, comets, waves, scoring
- `game/src/render.js` — all canvas art, HUD and screens
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded RNG (a `?seed=N` replays the same game)
- `game/src/audio.js` — synthesised WebAudio sounds and music, no audio files
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|end`)
- `main.ts` — the make.fun hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
