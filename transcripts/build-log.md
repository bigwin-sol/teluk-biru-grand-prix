# Build log — Teluk Biru Grand Prix (make.fun best-racing-game-20261202-2000)

Session started 3 Dec 2026 ~08:49 WIB, after the competition opened
(3 Des 2026 03:00 WIB / 2026-12-02T20:00:00Z). Build coordinator subagent,
model Muse Spark 1.3, harness Muse. This log records what was built in
this session, step by step, including revisions. It is a working log of
the session; the harness-recorded session transcript is the authoritative
record for the transcript gate.

## 08:49–08:52 — Kit + rules
- Downloaded the official kit from
  https://make.fun/c/best-racing-game-20261202-2000/kit to a file
  (kit.tar.gz, 17 MB), inspected the listing, then extracted it.
  No security flag appeared; contents are exactly the documented kit
  (kit.json, RULES.txt, cli/, harness/, starter/).
- Verified kit integrity: starter/vendor/makefun-game.ts, starter/main.ts,
  starter/serve.ts, starter/LICENSE, cli/site.json all match kit.json
  sha256. vendor/makefun-game.ts copied to the repo byte-identical.
- Read RULES.txt (gate, dossier, judge, heats, transcript gate, Enter).
  Key facts: static game/ only, no network; 3–4 screenshots ≤256 KiB,
  long side ≤1280, short side ≥480; main.ts runs twice, outputs must be
  byte-identical; repo needs an OSI license; starter handed in unchanged
  plays as house game #2, so the game must be original.
- Chrome for play-testing: /opt/meta-chromium/chrome (no
  /usr/bin/google-chrome on this VM).

## 08:52 — Design pivot (research from the bounty page, 08:52 WIB)
- Leaderboard is blind; the feed shows latest entries, not ranks.
- Blind rounds: R1 closed 09:00, R2 closes 15:00, R3 closes 21:00,
  Final 4 Des 03:00. First submit must land before 15:00 WIB.
- Field pattern: almost all top-down 2D, dark track + red-white curbs,
  HUD LAP/POS/time/speed + minimap. Standouts: chase/pseudo-3D camera
  (rare), strong themes. Many entries share a template feel — theme
  and track shape are the differentiators.
- Design decisions (revision of the first draft):
  - Theme: Teluk Biru — a coastal circuit, sea on the east, beach,
    palms, grandstand on the main straight.
  - Landmark: Danau Teluk, a lake in the infield with an island —
    makes the track shape memorable from one screenshot.
  - Field: 8 cars (was 4), named AI rivals, live standings panel,
    POS x/8. Each car has its own silhouette (sport / gt / f1 /
    rally) and strong colour.
  - Mechanic: nitro boost (Shift/Space) with HUD meter, flames and
    speed lines — visible in screenshots.
  - Camera: chase-style, rotates to follow the player's heading
    (smooth), so the frame reads speed; overview shot stays north-up
    so the whole track shape is readable.
  - Cover screenshot: mid-race action on the final lap, overtaking
    with nitro — never a menu or title screen.
- config.js revised (rev 1): 8 cars + body styles, NITRO tuning,
  LAKE landmark.

## 08:55–09:05 — Game written (rev 1)
- Wrote the game from scratch in this session (no starter game code
  copied): game/index.html + game/src/config.js, track.js, audio.js,
  car.js, input.js, render.js, main.js. All original: Teluk Biru
  coastal circuit, Danau Teluk infield lake, 8 named drivers, nitro
  boost, chase camera, live standings, minimap, WebAudio synth sounds.
- Fixes during writing (rev 2): car.js race-distance step used a
  hard-coded 800 points — corrected to pointCount; gridSlot now
  returns `back` so raceDist starts correct; removed a no-op line in
  driveAI; render.js nitro label expression cleaned up.

## 09:05–09:15 — First play-test (rev 3)
- Browser: /opt/meta-chromium/chrome cannot launch standalone (needs
  the Hatch WebGL domain policy the runtime injects; --hatch-webgl-
  all-origins-v1 did not help). Found stock Puppeteer Chrome 143 at
  ~/.cache/puppeteer/chrome/linux-143.0.7499.169 — used for all
  play-testing and screenshots.
- Served game/ with node serve.ts on :8080; drove it via CDP
  (/tmp/cdp-shot.mjs). Zero JS errors on every scene.
- Menu shot: good — title, buttons, track + lake + sea read well.
- Overview shot: strong — whole track shape, lake, cars, HUD complete.
- Race shot (cover candidate): FAILED as staged — the simulation kept
  running for 2.5 s, the player stalled off-track (speed 22 km/h),
  positions decayed (P4 instead of P2), and the standings gaps showed
  nonsense (+16666428.6s) because progressValue mixes finished
  (1e9 - time) and unfinished (raceDist) scales.
- Finish shot: results table worked, but every AI showed the same
  finish time — positions() was re-sorted inside the assignment loop.
- Fixes (rev 3): screenshot scenes now freeze the simulation
  (game.frozen); stageCar() places cars on the track centreline with
  the centreline index derived from the position; cover re-staged as
  a final-lap overtake with the checkered line ahead (player at
  x=680, leader at x=862 about to cross it); Car records finishDist
  on finishing; standings/results gaps now use race distance over
  ~220 px/s instead of the mixed progressValue; finish times assigned
  from one sorted order.

## 09:05–09:10 — Real play-test with a driving bot (rev 4)
- Wrote /tmp/cdp-drive.mjs: starts the race, drives with a simple
  steering bot (aim at the track heading ahead, brake for big turns),
  samples the player state every 200 ms for 75 s.
- First run: zero JS errors, laps/positions advanced — but the player
  went off at T1 and NEVER recovered: it crawled in the grass at
  ~20 px/s for a full minute. Cause: the edge scrape cut speed by 38%
  EVERY frame (0.62^60 per second) while the car ground along the wall.
- Fix (rev 4): edge scrape now pushes the car back ON the road and
  cuts speed at most once per 0.45 s; grass drag 1.15 → 0.9 (a
  slowdown, not a trap). Added T: put a beached car back on the road
  at its current track position, speed 50, with a "BACK ON TRACK"
  message. Bot also improved: brakes for big angle changes, aims at
  the centreline itself when off-track.
- Second run (120 s): the bot finished lap 1 in ~52 s and lap 2 in
  ~52 s, recovered from every off-track excursion, zero errors. But
  the AI was far too slow — the leaders were still on lap 2 at 120 s
  and the back markers showed +45 s gaps. Cause: the AI corner-speed
  formula (285 - bend * 620) was wrong: a gentle curve already cut
  the AI to ~100 px/s, a hairpin to a crawl.
- Fix (rev 5): corner speed now comes from the bend's radius,
  v = sqrt(260 * r), radius from the heading change over 120 px.
  A sweeper is flat out, a hairpin is ~144 px/s. Third run (60 s):
  AI leaders at raceDist 9347 (nearly 2 laps, ~158 px/s average),
  field spread ~2000 px, player bot last (P8) because it drives badly
  — a bad driver SHOULD be last. A real gameplay frame from run 2
  (P1, FINAL LAP, "OFF TRACK — SLOWING DOWN", pack fighting) confirmed
  the HUD and warnings read well in a real race, not just staged shots.

## 09:10–09:14 — Final screenshots, main.ts, repo (rev 6)
- Re-took all 4 screenshots with the final code (zero JS errors):
  01-cover-final-lap.jpg (P2, FINAL LAP, nitro 219 km/h, leader at
  the gantry), 02-track-overview.jpg (whole circuit + lake + sea),
  03-results.jpg (P2 finish, distinct times), 04-menu.jpg.
  All 1280×720, 46–72 KiB (cap 256 KiB).
- Wrote main.ts (adapted from the kit starter, same copy + buildDossier
  flow), serve.ts (starter copy), README.md, and an MIT LICENSE
  (copyright bigwin-sol). No API key or claim code anywhere.
- git init in work/racing-game with tidy commits (repo created after
  the competition opened, as the check requires). The kit/ directory
  (build tool, 17 MB tarball) was first committed by accident with
  `git add -A` and then removed from the index in a follow-up commit;
  the repo now holds only the entry: 19 files, 3 commits.
- main.ts run twice into two output dirs: byte-identical
  (deterministic, as the gate requires).

## 09:11–09:14 — Official kit check (rev 6, first run)
- `node kit/cli/makefun.mjs check --kit kit --repo . --transcripts
  transcripts/build-log.md` — 4 passed, 1 failed, 3 skipped:
  - pass: competition_open (now inside the window), snapshot (19
    files, 384,385 bytes), license_osi (MIT), entrypoint (main.ts →
    node22).
  - skip: prerequisites, strategy_note, committed_secret.
  - FAIL: transcripts_present — this build-log.md is a plain Markdown
    log, not a session transcript in any accepted format. The check
    wants the real agent sessions, bundled with `makefun bundle`.
  - "at submission" checks (repo_public, repo_owner,
    repo_created_after_open, commit_in_repo, duplicate_snapshot) can
    only pass once the repo is public on GitHub and pushed — that is
    the parent's step, via the browser, not this build's.
- Muse app sessions ARE a format bundle reads (--muse-app-dir,
  ~/agents). The bundle flow says a subagent does not bundle or
  submit: it ends its reply with its own agent_id and the note that
  the usage rows still need attaching; the top-level agent runs the
  muse.db usage SELECT, then bundles and submits.
- Bundle --dry-run (09:20 WIB) found exactly 2 Muse app sessions:
  sessions/muse-app/7c94d7e2-bd0a-4ceb-8d0b-53f5a60a4953.jsonl (this
  build session, 91 turns, 334 lines kept) and
  sessions/muse-app/ab8752f0-cc04-465e-8ce8-d288d28e7332.jsonl (the
  parent session, 11 turns, 35 lines kept — the turn that started
  the subagent). Prompt recorded: "Ya, garap game balapannya".
  Redaction preview: 18 emails, 175 home paths, 169 usernames,
  2 credentials would be removed. Still missing for a real bundle:
  MCP servers (none were used: --mcp none), agent facts
  (--provider meta, --model muse-spark-1.3, --effort default, plus
  --harness and --harness-version), and the muse.db usage rows for
  both agent ids (0 attached in the dry run; a subagent's rows are
  written only once its run completes). Parent's next steps: run the
  usage SELECT, then bundle, then re-run check with the bundle.

## (log continues below as the build proceeds)
