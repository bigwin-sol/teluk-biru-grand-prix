// Teluk Biru Grand Prix — track geometry.
// The circuit is a closed Catmull-Rom spline through the control points in
// config.js, resampled to evenly spaced points. Every car measures its race
// distance along this centreline, which is how laps, positions and the AI
// racing line all work.

import { TRACK_POINTS, TRACK_WIDTH, START_ANCHOR } from './config.js';

// One Catmull-Rom segment between p1 and p2, with p0 and p3 as neighbours.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

// Resample the closed spline to points about `step` px apart.
function resample(points, step) {
  const n = points.length;
  const dense = [];
  const perSegment = 24;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      dense.push(catmullRom(p0, p1, p2, p3, j / perSegment));
    }
  }
  // Walk the dense polyline and keep points `step` apart.
  const out = [dense[0]];
  let carry = 0;
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let seg = Math.hypot(dx, dy);
    if (seg === 0) continue;
    dx /= seg;
    dy /= seg;
    let at = carry;
    while (at + step <= seg) {
      at += step;
      out.push({ x: a.x + dx * at, y: a.y + dy * at });
    }
    carry = at + step - seg;
  }
  return out;
}

// Rotate the resampled loop so index 0 is the start/finish line.
function rotateToStart(points) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = (points[i].x - START_ANCHOR.x) ** 2 + (points[i].y - START_ANCHOR.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return points.slice(best).concat(points.slice(0, best));
}

const raw = resample(TRACK_POINTS.map(([x, y]) => ({ x, y })), 8);
const centre = rotateToStart(raw);
const N = centre.length;

// Cumulative distance along the loop, and heading at every point.
export const trackLength = (() => {
  let total = 0;
  for (let i = 0; i < N; i++) {
    const a = centre[i];
    const b = centre[(i + 1) % N];
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return total;
})();

const cumDist = new Float64Array(N + 1);
for (let i = 0; i < N; i++) {
  const a = centre[i];
  const b = centre[(i + 1) % N];
  cumDist[i + 1] = cumDist[i] + Math.hypot(b.x - a.x, b.y - a.y);
}

const headings = new Float64Array(N);
for (let i = 0; i < N; i++) {
  const a = centre[(i - 1 + N) % N];
  const b = centre[(i + 1) % N];
  headings[i] = Math.atan2(b.y - a.y, b.x - a.x);
}

// Curvature ahead of a point, as the heading change over the next 120 px:
// the AI brakes for it, and the renderer draws curbs where it is high.
const curvature = new Float64Array(N);
for (let i = 0; i < N; i++) {
  const ahead = (i + 15) % N;
  let d = headings[ahead] - headings[i];
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  curvature[i] = d;
}

export const halfWidth = TRACK_WIDTH / 2;
export const pointCount = N;

export function centrePoint(i) {
  return centre[((i % N) + N) % N];
}

export function pointHeading(i) {
  return headings[((i % N) + N) % N];
}

export function pointCurvature(i) {
  return curvature[((i % N) + N) % N];
}

export function distanceAt(i) {
  return cumDist[((i % N) + N) % N];
}

// Nearest centreline point to (x, y), searching a window around `hint`
// (the car's last index) and falling back to a full scan.
export function nearestPoint(x, y, hint) {
  let best = hint;
  let bestD = Infinity;
  const span = 48;
  for (let k = -span; k <= span; k++) {
    const i = ((hint + k) % N + N) % N;
    const dx = x - centre[i].x;
    const dy = y - centre[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (bestD > halfWidth * halfWidth * 4) {
    // Far from the hint (teleport or first frame): scan everything.
    for (let i = 0; i < N; i++) {
      const dx = x - centre[i].x;
      const dy = y - centre[i].y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// Signed distance from the centreline: positive is to the left of travel.
export function lateralOffset(x, y, index) {
  const p = centre[index];
  const h = headings[index];
  const dx = x - p.x;
  const dy = y - p.y;
  return -Math.sin(h) * dx + Math.cos(h) * dy;
}

// Point on the centreline `ahead` px ahead of index, shifted sideways.
export function pointAhead(index, ahead, lateral) {
  const steps = Math.round(ahead / 8);
  const i = ((index + steps) % N + N) % N;
  const p = centre[i];
  const h = headings[i];
  return { x: p.x - Math.sin(h) * lateral, y: p.y + Math.cos(h) * lateral, heading: h };
}

// Grid slot for the start: two columns, four rows behind the line.
export function gridSlot(position) {
  // position 0 is pole (front), 7 is last. Rows of two, 46 px apart.
  const row = Math.floor(position / 2);
  const col = position % 2; // 0 = left, 1 = right
  const back = 55 + row * 48;
  const steps = Math.round(back / 8);
  const i = ((N - steps) % N + N) % N;
  const p = centre[i];
  const h = headings[i];
  const lateral = col === 0 ? -30 : 30;
  return {
    x: p.x - Math.sin(h) * lateral,
    y: p.y + Math.cos(h) * lateral,
    angle: h,
    index: i,
    back,
  };
}

// Corner markers for scenery: the sharpest bends, for tyre stacks.
export function cornerSpots() {
  const spots = [];
  for (let i = 0; i < N; i += 4) {
    if (Math.abs(curvature[i]) > 0.16) {
      const last = spots[spots.length - 1];
      if (!last || Math.abs(i - last.index) > 40) {
        spots.push({ index: i, turn: curvature[i] > 0 ? 1 : -1 });
      }
    }
  }
  return spots;
}
