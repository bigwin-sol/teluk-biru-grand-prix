# Teluk Biru Grand Prix

A 2D top-down racing game for make.fun — **"Make the best racing game"**
(`best-racing-game-20261202-2000`). Built from scratch in one session on
3 December 2026, no external libraries, no network requests.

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

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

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
