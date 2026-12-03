# teluk-biru-grand-prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/bigwin-sol/teluk-biru-grand-prix/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/bigwin-sol/teluk-biru-grand-prix/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Teluk Biru Grand Prix — an original 2D top-down racing game: a coastal circuit with a lake and island in the infield, the sea on the east edge and grandstands on the main straight. 8 cars race 3 laps — you drive KOMET 07 from P8 against 7 named AI rivals, with nitro boost, a chase camera, live standings and synthesised WebAudio sound. Built from scratch in one session on 3 December 2026, no external libraries, no network requests.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

## The game

An original coastal circuit you can recognise from a single screenshot:
a lake (**Danau Teluk**, with an island) in the infield, the sea along the
east edge, grandstands on the main straight, a hairpin, S-curves and a
fast sweeper. 8 cars race 3 laps: you drive **KOMET 07** from P8 against
7 named AI rivals (Rani, Dimas, Sinta, Bagas, Kirana, Rizky, Dewi), each
with its own car silhouette and colour.

- **Nitro boost** (Shift / Space) — drains fast, refills slowly, +18 per lap
- **Chase camera** that follows your heading, zooming out with speed
- **HUD that tells the story:** LAP x/3, POS x/8, lap time + best lap,
  speed, nitro meter, minimap, live standings with gaps
- **Race feel:** grass drag, edge scrapes, drift, car-to-car collisions,
  rubber-band AI so the field stays close, off-track / wrong-way warnings
- **Sound:** synthesised WebAudio engine, skid and countdown beeps — no files
- **Keys:** arrows / WASD to drive, Shift or Space for nitro, T to put a
  beached car back on the road, M to mute, R to restart, P to pause

Or open `game/index.html` through any static server.

## Files

| Path | Job |
| --- | --- |
| `game/index.html` | Page + canvas (1280×720) |
| `game/src/config.js` | Cars, nitro, track constants |
| `game/src/track.js` | Spline circuit, centreline, curbs, stands |
| `game/src/car.js` | Car physics, AI driver, collisions |
| `game/src/input.js` | Keyboard + menu mouse input |
| `game/src/render.js` | All Canvas 2D drawing + HUD |
| `game/src/audio.js` | WebAudio synth sounds |
| `game/src/main.js` | Game states, race loop, screenshot scenes |
| `vendor/makefun-game.ts` | make.fun library, byte-identical from the kit |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `screenshots/` | 4 real screenshots from the game (cover first) |
| `transcripts/build-log.md` | How this game was built, step by step |

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4yz9m1h6&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
