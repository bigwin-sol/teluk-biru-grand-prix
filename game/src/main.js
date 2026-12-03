// Teluk Biru Grand Prix — the game itself: states, race logic, the chase
// camera and the loop. Menu → countdown → race → results, with pause,
// restart, and deterministic screenshot scenes under ?shot=.

import { Car } from './car.js';
import { Input } from './input.js';
import { Renderer, formatTime } from './render.js';
import { SoundEngine } from './audio.js';
import { CARS, TOTAL_LAPS, VIEW, WORLD } from './config.js';
import { gridSlot, trackLength, pointCount, centrePoint, nearestPoint, pointHeading } from './track.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sound = new SoundEngine();

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

// AI variety: each rival takes a different line and pace.
const AI_TUNING = [
  { aiOffset: -0.55, aiSkill: 1.0 },
  { aiOffset: 0.45, aiSkill: 0.99 },
  { aiOffset: -0.2, aiSkill: 0.97 },
  { aiOffset: 0.6, aiSkill: 0.98 },
  { aiOffset: -0.65, aiSkill: 0.96 },
  { aiOffset: 0.25, aiSkill: 0.99 },
  { aiOffset: -0.4, aiSkill: 0.95 },
];

function buildCars() {
  return CARS.map((def, i) => {
    const slot = gridSlot(i);
    const tuned = def.isPlayer ? def : { ...def, ...AI_TUNING[i - 1] };
    return new Car(tuned, slot);
  });
}

const game = {
  state: 'menu', // menu | countdown | racing | paused | finished
  cars: buildCars(),
  raceTime: 0,
  bestLap: null,
  countdown: 0,
  countdownShown: '',
  showHelp: false,
  message: '',
  messageSub: '',
  messageUntil: 0,
  lastOvertakePos: 8,
  camAngle: -Math.PI / 2,
  camZoom: 0.62,
  shake: 0,
  overview: false,
  frozen: false, // screenshot scenes hold still so the frame stays staged
};

const player = () => game.cars[0];

function positions() {
  return [...game.cars].sort((a, b) => b.progressValue() - a.progressValue());
}

function flashMessage(text, sub, seconds) {
  game.message = text;
  game.messageSub = sub || '';
  game.messageUntil = game.raceTime + seconds;
}

function startRace() {
  game.cars = buildCars();
  game.state = 'countdown';
  game.raceTime = 0;
  game.bestLap = null;
  game.countdown = 3.6;
  game.countdownShown = '';
  game.lastOvertakePos = game.cars.length;
  game.message = '';
  game.messageSub = '';
  sound.unlock();
}

function finishRace() {
  game.state = 'finished';
  sound.fanfare();
  sound.setEngine(0, false);
  sound.setSkid(0);
}

// Place a car exactly on the track at (x, y) with its centreline index
// derived from the position, so its race tracking starts correct.
function stageCar(car, x, y, angle, speed, raceDist) {
  car.x = x;
  car.y = y;
  car.angle = angle;
  car.speed = speed;
  car.raceDist = raceDist;
  car.trackIndex = nearestPoint(x, y, 0).index;
  car.prevIndex = car.trackIndex;
  car.maxDist = raceDist;
}

// Deterministic scenes for screenshots: ?shot=menu|race|overview|finish.
// The cover is a final-lap overtake with nitro, on the main straight,
// the checkered line ahead and the grandstand behind. Scenes are frozen:
// the simulation holds still so the staged frame does not decay.
function applyShot() {
  if (shot === 'menu') {
    game.state = 'menu';
    game.overview = true;
    game.frozen = true;
    return;
  }
  if (shot === 'race' || shot === 'overview' || shot === 'finish') {
    startRace();
    game.state = 'racing';
    game.frozen = true;
    game.raceTime = 96.4;
    game.bestLap = 31.842;
    const p = player();
    // Player on lap 3, P2, right on the leader's tail, nitro lit,
    // storming down the main straight toward the checkered line.
    const base = 2 * trackLength + trackLength * 0.97;
    p.lap = 2;
    p.lapStartTime = 64.6;
    p.nitroMeter = 62;
    p.nitroActive = true;
    stageCar(p, 680, 1246, 0.02, 238, base);
    stageCar(game.cars[1], 862, 1222, 0.01, 232, base + 58);
    stageCar(game.cars[2], 520, 1258, -0.04, 224, base - 150);
    stageCar(game.cars[3], 380, 1232, 0.05, 219, base - 300);
    // The rest of the field, further back on the straight.
    const backs = [430, 590, 760, 940];
    for (let i = 4; i < game.cars.length; i++) {
      const spot = centrePoint(nearestPoint(680 - backs[i - 4], 1246, 0).index);
      stageCar(game.cars[i], spot.x, spot.y, 0.02, 205, base - backs[i - 4]);
    }
    // Chase camera already looking where the player is heading.
    game.camAngle = p.angle;
    game.camZoom = 0.58;
    game.overview = shot === 'overview';
    if (shot === 'finish') {
      // Times by race distance: the leader first, the player P2.
      const order = [...game.cars].sort((a, b) => b.raceDist - a.raceDist);
      order.forEach((c, i) => {
        c.finished = true;
        c.finishTime = 118.4 + i * 1.7;
        c.finishDist = c.raceDist;
      });
      game.raceTime = 119.9;
      game.state = 'finished';
    }
    return;
  }
}

// --- input actions ---

function clickMenu(x, y) {
  for (const b of renderer.menuButtons()) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id === 'start') startRace();
      if (b.id === 'help') game.showHelp = !game.showHelp;
      if (b.id === 'sound') sound.toggleMute();
      return true;
    }
  }
  return false;
}

input.onKey = (code) => {
  sound.unlock();
  if (code === 'Enter' && game.state === 'menu') startRace();
  if (code === 'KeyM') sound.toggleMute();
  // T: put the car back on the road at its current track position, at a
  // crawl — the escape hatch for a car beached in the grass.
  if (code === 'KeyT' && game.state === 'racing') {
    const p = player();
    const spot = centrePoint(p.trackIndex);
    p.x = spot.x;
    p.y = spot.y;
    p.angle = pointHeading(p.trackIndex);
    p.speed = 50;
    p.slide = 0;
    flashMessage('BACK ON TRACK', '', 1.0);
  }
  if (code === 'KeyR' && (game.state === 'racing' || game.state === 'finished' || game.state === 'paused')) {
    startRace();
  }
  if ((code === 'KeyP' || code === 'Escape') && game.state === 'racing') game.state = 'paused';
  else if ((code === 'KeyP' || code === 'Escape') && game.state === 'paused') game.state = 'racing';
};

// --- update ---

function update(dt) {
  const p = player();
  if (game.frozen) return; // screenshot scene: hold the staged frame
  if (game.state === 'countdown') {
    game.countdown -= dt;
    const shown = game.countdown > 2.6 ? '3' : game.countdown > 1.6 ? '2' : game.countdown > 0.6 ? '1' : 'GO!';
    if (shown !== game.countdownShown) {
      game.countdownShown = shown;
      sound.countdownTick(shown === 'GO!');
    }
    if (game.countdown <= 0) {
      game.state = 'racing';
      game.raceTime = 0;
      for (const c of game.cars) c.lapStartTime = 0;
      flashMessage('GO!', '', 0.7);
    }
    return;
  }
  if (game.state !== 'racing') return;

  game.raceTime += dt;
  const pos = positions();
  const myPos = pos.indexOf(p) + 1;

  // Overtake call-out.
  if (myPos < game.lastOvertakePos) {
    flashMessage('OVERTAKE!', `P${myPos} — keep pushing`, 1.4);
    sound.overtakeBlip();
  }
  game.lastOvertakePos = myPos;

  p.drivePlayer(input, dt);
  for (const c of game.cars) {
    if (c !== p) c.driveAI(dt, game.raceTime, p.raceDist);
  }
  for (const c of game.cars) {
    const wasLap = c.lap;
    c.update(dt, game.raceTime);
    if (c.justLapped) {
      if (c === p) {
        if (c.lastLapTime != null) {
          if (game.bestLap == null || c.lastLapTime < game.bestLap) game.bestLap = c.lastLapTime;
          flashMessage(
            c.lap >= TOTAL_LAPS ? 'FINISH!' : c.lap === TOTAL_LAPS - 1 ? 'FINAL LAP!' : `LAP ${c.lap + 1}`,
            `Lap time ${formatTime(c.lastLapTime)}`,
            1.8,
          );
        }
        sound.lapChime();
      }
    }
    void wasLap;
  }
  // Car-to-car contact.
  for (let i = 0; i < game.cars.length; i++) {
    for (let j = i + 1; j < game.cars.length; j++) {
      game.cars[i].collideWith(game.cars[j]);
    }
  }

  // Sound follows the player.
  sound.setEngine(Math.abs(p.speed) / p.topSpeed, p.nitroActive);
  sound.setSkid(p.drifting ? 0.8 : p.offTrack ? 0.4 : 0);
  if (p.scraped) game.shake = Math.max(game.shake, 0.35);

  // Camera: chase the player's heading, smoothly.
  const targetAngle = p.angle;
  let diff = targetAngle - game.camAngle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  game.camAngle += diff * Math.min(1, dt * 3.2);
  const speedRatio = Math.abs(p.speed) / p.topSpeed;
  game.camZoom += (0.62 - speedRatio * 0.07 - (p.nitroActive ? 0.04 : 0) - game.camZoom) * Math.min(1, dt * 2);
  game.shake = Math.max(0, game.shake - dt * 1.4);

  if (p.finished) finishRace();
}

// --- draw ---

function draw(time) {
  const p = player();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();

  if (game.overview || game.state === 'menu') {
    // Whole-circuit view, north-up: the track shape reads at once.
    const s = Math.min(VIEW.width / WORLD.width, VIEW.height / WORLD.height) * 0.96;
    ctx.translate(VIEW.width / 2, VIEW.height / 2);
    ctx.scale(s, s);
    ctx.translate(-WORLD.width / 2, -WORLD.height / 2);
    renderer.drawWorld(ctx, time);
    for (const c of game.cars) {
      if (c !== p) renderer.drawCar(ctx, c, time, false);
    }
    renderer.drawCar(ctx, p, time, true);
  } else {
    // Chase camera: the car points up, the road rushes at you.
    const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;
    const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;
    ctx.translate(VIEW.width / 2 + shakeX, VIEW.height / 2 + shakeY);
    ctx.scale(game.camZoom, game.camZoom);
    ctx.rotate(-Math.PI / 2 - game.camAngle);
    ctx.translate(-p.x, -p.y);
    renderer.drawWorld(ctx, time);
    for (const c of game.cars) {
      if (c !== p) renderer.drawCar(ctx, c, time, false);
    }
    renderer.drawCar(ctx, p, time, true);
  }
  ctx.restore();

  // Speed lines at high speed or on nitro (screen space).
  const speedRatio = Math.abs(p.speed) / p.topSpeed;
  if ((speedRatio > 0.72 || p.nitroActive) && game.state === 'racing') {
    ctx.strokeStyle = `rgba(255,255,255,${p.nitroActive ? 0.5 : 0.28})`;
    ctx.lineWidth = 2;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + time * 0.4;
      const r1 = 300 + ((i * 37) % 120);
      const r2 = r1 + 40 + speedRatio * 60;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
  }

  if (game.state === 'menu') {
    renderer.drawMenu(ctx, game.showHelp, sound.muted);
  } else if (game.state === 'countdown') {
    renderer.drawHUD(ctx, {
      player: p,
      cars: game.cars,
      raceTime: 0,
      bestLap: null,
      positions: positions(),
      message: game.countdownShown,
      messageSub: game.countdownShown === 'GO!' ? '' : 'Get ready…',
    });
  } else if (game.state === 'racing') {
    renderer.drawHUD(ctx, {
      player: p,
      cars: game.cars,
      raceTime: game.raceTime,
      bestLap: game.bestLap,
      positions: positions(),
      message: game.raceTime < game.messageUntil ? game.message : '',
      messageSub: game.raceTime < game.messageUntil ? game.messageSub : '',
    });
  } else if (game.state === 'paused') {
    renderer.drawHUD(ctx, {
      player: p,
      cars: game.cars,
      raceTime: game.raceTime,
      bestLap: game.bestLap,
      positions: positions(),
      message: '',
      messageSub: '',
    });
    renderer.drawPaused(ctx);
  } else if (game.state === 'finished') {
    renderer.drawResults(ctx, positions(), p, game.raceTime, game.bestLap);
  }
}

// --- loop ---

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'menu' && input.consumeClick()) {
    clickMenu(input.mouse.x, input.mouse.y);
  } else {
    input.consumeClick();
  }
  update(dt);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

applyShot();
requestAnimationFrame(frame);

// Test hook: the play-test driver reads state without touching the DOM.
window.__race = {
  game,
  state: () => game.state,
  player: () => {
    const p = player();
    return {
      x: p.x,
      y: p.y,
      speed: p.speed,
      lap: p.lap,
      raceDist: p.raceDist,
      nitroMeter: p.nitroMeter,
      offTrack: p.offTrack,
      wrongWay: p.wrongWay,
      finished: p.finished,
    };
  },
  positions: () => positions().map((c) => c.def.name),
  headingAt: (i) => pointHeading(i),
  pointAt: (i) => centrePoint(i),
  trackLength,
  start: startRace,
};
