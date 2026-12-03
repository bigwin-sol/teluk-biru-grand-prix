// Teluk Biru Grand Prix — cars: arcade physics, AI drivers, nitro.
// One class drives the player and the seven AI rivals; the AI follows the
// racing line and brakes for corners, with a little rubber-banding so the
// field stays close for a whole race.

import {
  nearestPoint,
  lateralOffset,
  pointAhead,
  pointHeading,
  pointCurvature,
  trackLength,
  pointCount,
  halfWidth,
} from './track.js';
import { NITRO } from './config.js';

const CAR_HALF_LENGTH = 20;
const CAR_HALF_WIDTH = 10;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

export class Car {
  constructor(def, slot) {
    this.def = def;
    this.x = slot.x;
    this.y = slot.y;
    this.angle = slot.angle;
    this.speed = 0; // px/s along the heading
    this.slide = 0; // lateral drift velocity, px/s
    this.steer = 0;
    this.throttle = 0;
    this.brake = 0;
    this.nitro = 0;
    this.nitroActive = false;
    this.nitroMeter = 55;
    this.trackIndex = slot.index;
    this.raceDist = -(slot.back ?? 55); // metres behind the line, negative
    this.lap = 0;
    this.finished = false;
    this.finishTime = null;
    this.finishDist = null;
    this.lastLapTime = null;
    this.lapStartTime = 0;
    this.offTrack = false;
    this.drifting = false;
    this.wrongWay = false;
    this.wrongWayTime = 0;
    this.aiOffset = (def.aiOffset ?? 0) * halfWidth * 0.5;
    this.aiSkill = def.aiSkill ?? 1;
    this.skidMarks = [];
  }

  get topSpeed() {
    return this.def.topSpeed + (this.nitroActive ? NITRO.topSpeedBonus : 0);
  }

  // --- input: player sets throttle/brake/steer/nitro from keys; AI decides.
  drivePlayer(input, dt) {
    this.throttle = input.up ? 1 : 0;
    this.brake = input.down ? 1 : 0;
    const steerTarget = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    this.steer += (steerTarget - this.steer) * Math.min(1, dt * 14);
    const wantNitro = (input.nitro || input.space) && this.nitroMeter > 1;
    this.nitroActive = wantNitro && this.speed > 40;
  }

  driveAI(dt, raceTime, playerDist) {
    // Follow a point ahead on the racing line, with a personal offset.
    const lookAhead = 60 + this.speed * 0.55;
    const target = pointAhead(this.trackIndex, lookAhead, this.aiOffset);
    const want = Math.atan2(target.y - this.y, target.x - this.x);
    const diff = angleDiff(want, this.angle);
    const steerTarget = clamp(diff * 2.2, -1, 1);
    this.steer += (steerTarget - this.steer) * Math.min(1, dt * 9);
    // Brake for the corner ahead: safe speed from the bend's radius,
    // v = sqrt(a * r) — a sweeper is flat out, a hairpin is slow.
    // (The old linear formula, 285 - bend * 620, crawled every corner
    // at ~100 px/s and left the field minutes behind a decent driver.)
    const bend = Math.abs(pointCurvature(this.trackIndex + 18));
    const radius = bend > 0.01 ? 120 / bend : Infinity;
    const cornerSpeed = Math.sqrt(260 * radius);
    const wantSpeed = Math.min(this.def.topSpeed * this.aiSkill, cornerSpeed);
    this.throttle = this.speed < wantSpeed ? 1 : 0;
    this.brake = this.speed > wantSpeed + 25 ? 1 : 0;
    // Rubber-band: a rival far behind the player finds a little extra
    // pace, one far ahead eases off, so the field stays close.
    const gap = playerDist - this.raceDist;
    const band = clamp(gap / 900, -0.06, 0.08);
    if (band > 0 && this.speed < this.def.topSpeed * (1 + band)) this.throttle = 1;
    if (band < 0 && this.speed > this.def.topSpeed * (1 + band)) this.throttle = 0;
    // AI uses nitro on the main straight when it has some.
    const onStraight = bend < 0.05;
    this.nitroActive = onStraight && this.nitroMeter > 30 && this.speed > 150;
  }

  // --- physics step.
  update(dt, raceTime) {
    // Nitro meter.
    if (this.nitroActive) {
      this.nitroMeter = Math.max(0, this.nitroMeter - NITRO.drainPerSec * dt);
      if (this.nitroMeter <= 0) this.nitroActive = false;
    } else {
      this.nitroMeter = Math.min(NITRO.max, this.nitroMeter + NITRO.refillPerSec * dt);
    }

    // Longitudinal forces.
    const accel = this.def.accel * (this.nitroActive ? NITRO.accelMultiplier : 1);
    if (this.throttle) this.speed += accel * dt;
    if (this.brake) this.speed -= 300 * dt;
    // Drag grows with speed; grass drags harder, but a car off the road
    // can still drive back on — it is a slowdown, not a trap.
    const drag = this.offTrack ? 0.9 : 0.22 + (this.speed / this.topSpeed) * 0.5;
    this.speed -= this.speed * drag * dt;
    if (!this.throttle && !this.brake) this.speed -= Math.sign(this.speed) * 26 * dt;
    if (this.speed < 0) this.speed = Math.max(this.speed, -55); // reverse, slow
    if (this.speed > this.topSpeed) this.speed = this.topSpeed;

    // Steering: sharper at low speed, and it slides the rear out.
    const speedRatio = clamp(Math.abs(this.speed) / this.topSpeed, 0, 1);
    const turnRate = 2.6 * (1 - speedRatio * 0.55) * this.def.grip;
    const direction = this.speed >= 0 ? 1 : -1;
    this.angle += this.steer * turnRate * speedRatio * dt * direction;
    const slideTarget = -this.steer * speedRatio * this.speed * 0.22;
    this.slide += (slideTarget - this.slide) * Math.min(1, dt * 6);
    this.drifting = Math.abs(this.slide) > 42 && Math.abs(this.speed) > 120;

    // Move: forward speed plus lateral slide.
    const fx = Math.cos(this.angle);
    const fy = Math.sin(this.angle);
    const lx = -fy;
    const ly = fx;
    this.x += (fx * this.speed + lx * this.slide) * dt;
    this.y += (fy * this.speed + ly * this.slide) * dt;

    // Track limits: the centreline is the truth; outside it is grass.
    const near = nearestPoint(this.x, this.y, this.trackIndex);
    this.trackIndex = near.index;
    this.offTrack = near.dist > halfWidth - 6;
    if (near.dist > halfWidth + CAR_HALF_WIDTH) {
      // Scrape the edge: push back onto the road and bleed speed once per
      // scrape (a cooldown), so a car grinding the wall can still recover
      // instead of losing 38% of its speed every single frame.
      const p = near;
      const h = pointHeading(p.index);
      const lat = lateralOffset(this.x, this.y, p.index);
      const over = near.dist - (halfWidth - 4);
      const push = Math.sign(lat) || 1;
      this.x -= -Math.sin(h) * push * over;
      this.y -= Math.cos(h) * push * over;
      this.scrapeCooldown = (this.scrapeCooldown ?? 0) - dt;
      if (this.scrapeCooldown <= 0) {
        this.speed *= 0.72;
        this.slide *= 0.4;
        this.scrapeCooldown = 0.45;
      }
      this.scraped = true;
    } else {
      this.scraped = false;
    }

    // Race distance: accumulate the signed step along the centreline.
    const idx = this.trackIndex;
    const prev = this.prevIndex ?? idx;
    const half = Math.floor(pointCount / 2);
    let step = idx - prev;
    if (step > half) step -= pointCount;
    if (step < -half) step += pointCount;
    // Guard: a jump means a teleport, not driving.
    if (Math.abs(step) < 60) {
      this.raceDist += step * (trackLength / pointCount);
    }
    this.prevIndex = idx;

    // Wrong way: race distance shrinking for a while.
    if (this.raceDist < (this.maxDist ?? -Infinity) - 30) {
      this.wrongWayTime += dt;
      if (this.wrongWayTime > 0.8) this.wrongWay = true;
    } else {
      this.wrongWayTime = 0;
      this.wrongWay = false;
    }
    this.maxDist = Math.max(this.maxDist ?? -Infinity, this.raceDist);

    // Laps.
    const lapNow = Math.floor(this.raceDist / trackLength);
    if (lapNow > this.lap) {
      this.lastLapTime = raceTime - this.lapStartTime;
      this.lapStartTime = raceTime;
      this.lap = lapNow;
      this.nitroMeter = Math.min(NITRO.max, this.nitroMeter + NITRO.lapBonus);
      this.justLapped = true;
    } else {
      this.justLapped = false;
    }
    if (!this.finished && this.lap >= 3) {
      this.finished = true;
      this.finishTime = raceTime;
      this.finishDist = this.raceDist;
    }

    // Skid marks while drifting.
    if (this.drifting) {
      this.skidMarks.push({ x: this.x, y: this.y, a: this.angle, life: 1 });
      if (this.skidMarks.length > 40) this.skidMarks.shift();
    }
    for (const m of this.skidMarks) m.life -= dt * 0.25;
    this.skidMarks = this.skidMarks.filter((m) => m.life > 0);
  }

  // Push two cars apart on contact; both lose a little speed.
  collideWith(other) {
    const dx = other.x - this.x;
    const dy = other.y - this.y;
    const d = Math.hypot(dx, dy);
    const min = CAR_HALF_LENGTH + 6;
    if (d === 0 || d >= min) return;
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    this.x -= nx * push;
    this.y -= ny * push;
    other.x += nx * push;
    other.y += ny * push;
    this.speed *= 0.94;
    other.speed *= 0.94;
  }

  // Progress used for positions: finished cars by finish time, the rest by
  // race distance. Higher is further ahead.
  progressValue() {
    if (this.finished) return 1e9 - this.finishTime;
    return this.raceDist;
  }
}
