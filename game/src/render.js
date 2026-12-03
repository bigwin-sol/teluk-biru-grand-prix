// Teluk Biru Grand Prix — rendering: the coastal circuit, the cars, the
// chase camera and the HUD. Everything is drawn with the Canvas 2D API;
// there are no image assets, so the game loads nothing.

import {
  centrePoint,
  pointCount,
  pointHeading,
  pointCurvature,
  nearestPoint,
  cornerSpots,
  halfWidth,
  trackLength,
} from './track.js';
import { COLORS, WORLD, VIEW, TOTAL_LAPS, LAKE, mulberry32 } from './config.js';

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

// Body silhouettes: four shapes so the cars read apart at a glance.
function drawCarBody(ctx, body, color, dark, accent) {
  ctx.fillStyle = color;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  if (body === 'f1') {
    // Open-wheel: long nose, wide rear wing, exposed wheels.
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(10, -5);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-18, -9);
    ctx.lineTo(-22, -9);
    ctx.lineTo(-22, 9);
    ctx.lineTo(-18, 9);
    ctx.lineTo(-8, 6);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.fillRect(-24, -12, 5, 4);
    ctx.fillRect(-24, 8, 5, 4);
    ctx.fillRect(14, -11, 4, 3);
    ctx.fillRect(14, 8, 4, 3);
    ctx.fillStyle = accent;
    ctx.fillRect(-2, -4, 8, 8);
  } else if (body === 'gt') {
    // Grand tourer: long bonnet, cabin set back, big rear wing.
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(24, 0, 22, 4);
    ctx.lineTo(12, 8);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-20, 7);
    ctx.lineTo(-20, -7);
    ctx.lineTo(-14, -9);
    ctx.lineTo(12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.fillRect(-23, -11, 4, 22);
    ctx.fillStyle = 'rgba(20,30,50,0.85)';
    ctx.beginPath();
    ctx.roundRect(-4, -6, 12, 12, 3);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(8, -7, 5, 14);
  } else if (body === 'rally') {
    // Rally: short, tall, roof scoop, mud flaps.
    ctx.beginPath();
    ctx.moveTo(18, -6);
    ctx.quadraticCurveTo(21, 0, 18, 6);
    ctx.lineTo(8, 9);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-19, 6);
    ctx.lineTo(-19, -6);
    ctx.lineTo(-14, -9);
    ctx.lineTo(8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(20,30,50,0.85)';
    ctx.beginPath();
    ctx.roundRect(-6, -6, 11, 12, 3);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-1, -8, 4, 16);
    ctx.fillStyle = dark;
    ctx.fillRect(-20, -10, 3, 5);
    ctx.fillRect(-20, 5, 3, 5);
  } else {
    // Sport: sleek wedge, white centre stripe.
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(14, -7);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-20, 6);
    ctx.lineTo(-10, 9);
    ctx.lineTo(14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(20,30,50,0.85)';
    ctx.beginPath();
    ctx.roundRect(-2, -5, 10, 10, 3);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-16, -2.5, 30, 5);
  }
  // Wheels.
  ctx.fillStyle = '#16181c';
  ctx.fillRect(12, -11, 7, 4);
  ctx.fillRect(12, 7, 7, 4);
  ctx.fillRect(-14, -11, 7, 4);
  ctx.fillRect(-14, 7, 7, 4);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scenery = this.buildScenery();
  }

  buildScenery() {
    const rand = mulberry32(20261203);
    const trees = [];
    let guard = 0;
    while (trees.length < 90 && guard++ < 900) {
      const x = 40 + rand() * (WORLD.width - 80);
      const y = 40 + rand() * (WORLD.height - 80);
      const near = nearestPoint(x, y, 0);
      if (near.dist < halfWidth + 55) continue;
      // Keep out of the lake and the sea.
      const lx = (x - LAKE.x) / (LAKE.rx + 40);
      const ly = (y - LAKE.y) / (LAKE.ry + 40);
      if (lx * lx + ly * ly < 1) continue;
      if (x > 2252) continue;
      trees.push({ x, y, r: 13 + rand() * 9, shade: rand() });
    }
    const patches = [];
    for (let i = 0; i < 130; i++) {
      patches.push({
        x: rand() * WORLD.width,
        y: rand() * WORLD.height,
        rx: 30 + rand() * 90,
        ry: 18 + rand() * 50,
        light: rand() > 0.5,
      });
    }
    const crowd = [];
    for (let i = 0; i < 260; i++) {
      crowd.push({ x: 520 + rand() * 800, y: 1348 + rand() * 56, c: rand() });
    }
    return { trees, patches, crowd, corners: cornerSpots() };
  }

  // ---- world ----

  drawWorld(ctx, time) {
    // Grass.
    ctx.fillStyle = COLORS.grassDark;
    ctx.fillRect(-80, -80, WORLD.width + 160, WORLD.height + 160);
    for (const p of this.scenery.patches) {
      ctx.fillStyle = p.light ? COLORS.grassPatch : COLORS.grassLight;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sea and beach on the east edge.
    ctx.fillStyle = COLORS.sand;
    ctx.fillRect(2252, -80, 40, WORLD.height + 160);
    ctx.fillStyle = COLORS.sea;
    ctx.fillRect(2292, -80, WORLD.width - 2292 + 80, WORLD.height + 160);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let y = 60; y < WORLD.height; y += 130) {
      ctx.beginPath();
      ctx.moveTo(2300, y);
      ctx.quadraticCurveTo(2330, y + 14, 2362, y);
      ctx.stroke();
    }
    // Palm shadows on the beach.
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let y = 120; y < WORLD.height; y += 210) {
      ctx.beginPath();
      ctx.ellipse(2272, y, 16, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Danau Teluk, the infield lake, with its island.
    ctx.fillStyle = COLORS.seaDeep;
    ctx.beginPath();
    ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.sea;
    ctx.beginPath();
    ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx - 16, LAKE.ry - 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx - 40, LAKE.ry - 30, 0, 0.4, 2.2);
    ctx.stroke();
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath();
    ctx.ellipse(LAKE.x, LAKE.y, LAKE.islandRx, LAKE.islandRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.tree;
    ctx.beginPath();
    ctx.arc(LAKE.x - 28, LAKE.y - 8, 12, 0, Math.PI * 2);
    ctx.arc(LAKE.x + 22, LAKE.y + 12, 10, 0, Math.PI * 2);
    ctx.arc(LAKE.x + 40, LAKE.y - 14, 8, 0, Math.PI * 2);
    ctx.fill();

    this.drawTrack(ctx);
    this.drawGrandstands(ctx);
    this.drawTrees(ctx);
  }

  drawTrack(ctx) {
    // Asphalt: stroke the centreline wide, with a darker edge underneath.
    const trace = (width, style) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= pointCount; i++) {
        const p = centrePoint(i);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
    };
    trace(halfWidth * 2 + 14, COLORS.asphaltEdge);
    trace(halfWidth * 2, COLORS.asphalt);

    // Red-white curbs on the outside of the sharp corners.
    for (const spot of this.scenery.corners) {
      const dir = spot.turn; // +1 left bend, -1 right bend
      for (let k = 0; k < 14; k++) {
        const i = spot.index + k * 2 - 14;
        const p = centrePoint(i);
        const h = pointHeading(i);
        // Outside edge of the bend.
        const side = -dir;
        const ex = p.x - Math.sin(h) * side * (halfWidth + 5);
        const ey = p.y + Math.cos(h) * side * (halfWidth + 5);
        const nx = p.x - Math.sin(h) * side * (halfWidth - 5);
        const ny = p.y + Math.cos(h) * side * (halfWidth - 5);
        ctx.strokeStyle = k % 2 === 0 ? COLORS.curbRed : COLORS.curbWhite;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }

    // Centre dashes.
    ctx.strokeStyle = 'rgba(232,232,232,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 30]);
    ctx.beginPath();
    for (let i = 0; i <= pointCount; i++) {
      const p = centrePoint(i);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Edge lines.
    ctx.strokeStyle = COLORS.lineWhite;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= pointCount; i++) {
        const p = centrePoint(i);
        const h = pointHeading(i);
        const x = p.x - Math.sin(h) * side * (halfWidth - 6);
        const y = p.y + Math.cos(h) * side * (halfWidth - 6);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Start / finish: checkered band across the track at index 0.
    const p0 = centrePoint(0);
    const h0 = pointHeading(0);
    const ux = Math.cos(h0);
    const uy = Math.sin(h0);
    const vx = -Math.sin(h0);
    const vy = Math.cos(h0);
    const rows = 2;
    const cols = 12;
    const cellW = (halfWidth * 2) / cols;
    const cellH = 9;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f5f5f5';
        const bx = p0.x - ux * cellH + vx * (-halfWidth + c * cellW);
        const by = p0.y - uy * cellH + vy * (-halfWidth + c * cellW);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(h0);
        ctx.fillRect(0, 0, cellH, cellW);
        ctx.restore();
      }
    }
    // Gantry over the line.
    ctx.save();
    ctx.translate(p0.x, p0.y);
    ctx.rotate(h0);
    ctx.fillStyle = '#20242c';
    ctx.fillRect(-8, -halfWidth - 26, 16, 26);
    ctx.fillRect(-8, halfWidth, 16, 26);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-8, -halfWidth - 30, 16, halfWidth * 2 + 60);
    ctx.fillStyle = '#14181f';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(0, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('TELUK BIRU', 0, 0);
    ctx.restore();
    ctx.restore();
  }

  drawGrandstands(ctx) {
    const blocks = [
      { x: 520, c: COLORS.grandstandA },
      { x: 800, c: COLORS.grandstandB },
      { x: 1080, c: COLORS.grandstandC },
    ];
    for (const b of blocks) {
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, 1342, 250, 62);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let r = 0; r < 3; r++) ctx.fillRect(b.x, 1358 + r * 16, 250, 4);
      ctx.fillStyle = '#20242c';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TRIBUN', b.x + 125, 1400);
    }
    // Crowd dots.
    for (const d of this.scenery.crowd) {
      const palette = ['#fff', '#ffd23e', '#ff6b6b', '#7ec8ff', '#9dff8a'];
      ctx.fillStyle = palette[Math.floor(d.c * palette.length)];
      ctx.fillRect(d.x, d.y, 3, 3);
    }
  }

  drawTrees(ctx) {
    for (const t of this.scenery.trees) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(t.x + 5, t.y + 6, t.r, t.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.shade > 0.5 ? COLORS.tree : COLORS.treeDark;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tyre stacks guarding the corner apexes.
    for (const spot of this.scenery.corners) {
      const p = centrePoint(spot.index);
      const h = pointHeading(spot.index);
      const side = -spot.turn;
      const x = p.x - Math.sin(h) * side * (halfWidth + 26);
      const y = p.y + Math.cos(h) * side * (halfWidth + 26);
      for (let k = -1; k <= 1; k++) {
        ctx.fillStyle = '#181a1e';
        ctx.beginPath();
        ctx.arc(x + k * 15 * Math.cos(h), y + k * 15 * Math.sin(h), 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3a3d44';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  // ---- cars ----

  drawCar(ctx, car, time, isPlayer) {
    const def = car.def;
    // Skid marks.
    for (const m of car.skidMarks) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.a);
      ctx.fillStyle = `rgba(15,15,18,${0.35 * m.life})`;
      ctx.fillRect(-16, -11, 26, 4);
      ctx.fillRect(-16, 7, 26, 4);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nitro flames.
    if (car.nitroActive) {
      const flick = 14 + Math.sin(time * 40 + car.x) * 5;
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-22 - flick - 12, 0);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.moveTo(-22, -3);
      ctx.lineTo(-22 - flick, 0);
      ctx.lineTo(-22, 3);
      ctx.closePath();
      ctx.fill();
    }
    drawCarBody(ctx, def.body, def.color, def.dark, def.accent);
    ctx.restore();

    if (isPlayer) {
      // "YOU" marker so the eye finds the player car at once.
      const bob = Math.sin(time * 5) * 3;
      ctx.save();
      ctx.translate(car.x, car.y - 34 + bob);
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#14181f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(-8, -4);
      ctx.lineTo(8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 3;
      ctx.strokeText('YOU', 0, -10);
      ctx.fillText('YOU', 0, -10);
      ctx.restore();
    }
  }

  // ---- HUD (screen space) ----

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawHUD(ctx, state) {
    const { player, cars, raceTime, bestLap, positions, message, messageSub } = state;
    const lap = Math.min(player.lap + 1, TOTAL_LAPS);
    ctx.textBaseline = 'alphabetic';

    // Top-left: lap + times.
    this.panel(ctx, 16, 14, 218, 108);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('LAP', 30, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(`${lap} / ${TOTAL_LAPS}`, 30, 70);
    ctx.fillStyle = player.lap >= TOTAL_LAPS - 1 ? '#ffd23e' : '#9fb2d8';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText(player.lap >= TOTAL_LAPS - 1 ? 'FINAL LAP' : 'TELUK BIRU', 30, 92);
    ctx.fillStyle = '#9fb2d8';
    ctx.font = '12px Arial, sans-serif';
    ctx.fillText(`TIME  ${formatTime(raceTime)}`, 30, 112);
    ctx.fillText(`BEST  ${formatTime(bestLap)}`, 132, 112);

    // Top-centre: position.
    const pos = positions.indexOf(player) + 1;
    this.panel(ctx, VIEW.width / 2 - 78, 14, 156, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('POSITION', VIEW.width / 2, 36);
    ctx.fillStyle = pos === 1 ? '#ffd23e' : '#ffffff';
    ctx.font = 'bold 36px Arial, sans-serif';
    ctx.fillText(`P${pos}`, VIEW.width / 2 - 18, 72);
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`/ ${cars.length}`, VIEW.width / 2 + 42, 72);

    // Top-right: speed + nitro.
    const kmh = Math.round(Math.abs(player.speed) * 0.92);
    this.panel(ctx, VIEW.width - 234, 14, 218, 108);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('SPEED', VIEW.width - 30, 36);
    ctx.fillStyle = player.nitroActive ? '#ff9d00' : '#ffffff';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText(`${kmh}`, VIEW.width - 78, 76);
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('km/h', VIEW.width - 30, 76);
    // Nitro meter.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width - 204, 92, 158, 12, 6);
    ctx.fill();
    const nw = (player.nitroMeter / 100) * 158;
    ctx.fillStyle = player.nitroMeter > 25 ? '#ff9d00' : '#ff5252';
    if (nw > 0) {
      ctx.beginPath();
      ctx.roundRect(VIEW.width - 204, 92, nw, 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NITRO [SHIFT]', VIEW.width - 204, 88);

    // Bottom-left: minimap.
    this.drawMinimap(ctx, cars, player);

    // Bottom-right: live standings.
    this.drawStandings(ctx, positions, player, raceTime);

    // Centre message.
    if (message) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px Arial, sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.strokeText(message, VIEW.width / 2, 300);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(message, VIEW.width / 2, 300);
      if (messageSub) {
        ctx.font = 'bold 22px Arial, sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeText(messageSub, VIEW.width / 2, 340);
        ctx.fillStyle = '#ffd23e';
        ctx.fillText(messageSub, VIEW.width / 2, 340);
      }
    }

    // Off-track / wrong-way warnings.
    if (player.wrongWay) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillStyle = '#ff5252';
      ctx.fillText('⚠ WRONG WAY — TURN AROUND', VIEW.width / 2, 420);
    } else if (player.offTrack && Math.abs(player.speed) > 30) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillStyle = '#ffb74d';
      ctx.fillText('OFF TRACK — SLOWING DOWN', VIEW.width / 2, 420);
    }
    if (player.drifting) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillStyle = '#9dff8a';
      ctx.fillText('DRIFT!', VIEW.width / 2, 452);
    }
  }

  drawMinimap(ctx, cars, player) {
    const x0 = 16;
    const y0 = VIEW.height - 150;
    const w = 200;
    const h = 134;
    this.panel(ctx, x0, y0, w, h);
    const sx = w / WORLD.width;
    const sy = h / WORLD.height;
    const s = Math.min(sx, sy);
    const ox = x0 + (w - WORLD.width * s) / 2;
    const oy = y0 + (h - WORLD.height * s) / 2;
    // Lake.
    ctx.fillStyle = COLORS.sea;
    ctx.beginPath();
    ctx.ellipse(ox + LAKE.x * s, oy + LAKE.y * s, LAKE.rx * s, LAKE.ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Track.
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= pointCount; i++) {
      const p = centrePoint(i);
      const x = ox + p.x * s;
      const y = oy + p.y * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    // Start tick.
    const sp = centrePoint(0);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox + sp.x * s - 5, oy + sp.y * s);
    ctx.lineTo(ox + sp.x * s + 5, oy + sp.y * s);
    ctx.stroke();
    // Cars.
    for (const car of cars) {
      ctx.fillStyle = car.def.color;
      ctx.beginPath();
      ctx.arc(ox + car.x * s, oy + car.y * s, car === player ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (car === player) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  drawStandings(ctx, positions, player, raceTime) {
    const x0 = VIEW.width - 234;
    const y0 = VIEW.height - 150;
    const w = 218;
    const rowH = 15.5;
    const h = 26 + positions.length * rowH;
    this.panel(ctx, x0, y0, w, h);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb2d8';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('LIVE STANDINGS', x0 + 12, y0 + 17);
    positions.forEach((car, i) => {
      const y = y0 + 30 + i * rowH;
      const isPlayer = car === player;
      if (isPlayer) {
        ctx.fillStyle = 'rgba(255,210,62,0.18)';
        ctx.fillRect(x0 + 4, y - 11, w - 8, rowH);
      }
      ctx.fillStyle = car.def.color;
      ctx.fillRect(x0 + 12, y - 9, 10, 10);
      ctx.fillStyle = isPlayer ? '#ffd23e' : '#ffffff';
      ctx.font = (isPlayer ? 'bold ' : '') + '12px Arial, sans-serif';
      ctx.fillText(`${i + 1}. ${car.def.name}`, x0 + 28, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9fb2d8';
      // Gap in seconds from the leader's race distance (a finished car
      // shows its finish time instead).
      const leader = positions[0];
      const leaderDist = leader.finished ? leader.finishDist : leader.raceDist;
      const carDist = car.finished ? car.finishDist : car.raceDist;
      const gap = car.finished
        ? formatTime(car.finishTime)
        : leader === car
          ? 'LEADER'
          : `+${Math.max(0, (leaderDist - carDist) / 220).toFixed(1)}s`;
      ctx.fillText(gap, x0 + w - 10, y);
      ctx.textAlign = 'left';
    });
  }

  // ---- screens ----

  menuButtons() {
    return [
      { id: 'start', x: VIEW.width / 2 - 190, y: 470, w: 380, h: 62 },
      { id: 'help', x: VIEW.width / 2 - 190, y: 544, w: 185, h: 46 },
      { id: 'sound', x: VIEW.width / 2 + 5, y: 544, w: 185, h: 46 },
    ];
  }

  drawMenu(ctx, showHelp, muted) {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('SIRKUIT TELUK BIRU  •  3 LAPS  •  8 CARS', VIEW.width / 2, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.strokeText('TELUK BIRU', VIEW.width / 2, 218);
    ctx.fillText('TELUK BIRU', VIEW.width / 2, 218);
    ctx.fillStyle = '#7ec8ff';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('GRAND PRIX', VIEW.width / 2, 268);
    ctx.fillStyle = '#d7e3f4';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Coastal circuit racing — out-brake the field, ride the nitro, own the lake.', VIEW.width / 2, 306);
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText('8 drivers. 3 laps. One lake in the middle. No excuses.', VIEW.width / 2, 334);

    const [start, help, sound] = this.menuButtons();
    // Start button.
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.roundRect(start.x, start.y, start.w, start.h, 12);
    ctx.fill();
    ctx.fillStyle = '#14181f';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('▶  START RACE', VIEW.width / 2, start.y + 40);
    // Help / sound buttons.
    for (const b of [help, sound]) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('HOW TO PLAY', VIEW.width / 2 - 97, help.y + 30);
    ctx.fillText(muted ? 'SOUND: OFF' : 'SOUND: ON', VIEW.width / 2 + 97, sound.y + 30);

    ctx.fillStyle = '#9fb2d8';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('Arrows / WASD to drive  •  SHIFT or SPACE for nitro  •  P pause  •  M mute', VIEW.width / 2, 622);
    ctx.fillText('Or press ENTER to start', VIEW.width / 2, 648);

    if (showHelp) {
      this.panel(ctx, VIEW.width / 2 - 330, 380 - 200, 660, 190);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('HOW TO PLAY', VIEW.width / 2, 208);
      ctx.font = '16px Arial, sans-serif';
      ctx.fillStyle = '#d7e3f4';
      const lines = [
        'Drive with ↑ ↓ ← → or W A S D. Brake early for the hairpin —',
        'the corners reward it. Hold SHIFT / SPACE for nitro; it refills',
        'slowly and tops up every lap. Grass slows you down, the walls',
        'scrape your speed off. Pass all 7 rivals and win 3 laps around',
        'Danau Teluk. First across the line after lap 3 takes the race.',
      ];
      lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 240 + i * 26));
    }
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px Arial, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText('Press P to resume  •  R to restart', VIEW.width / 2, 372);
  }

  drawResults(ctx, positions, player, raceTime, bestLap) {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const pos = positions.indexOf(player) + 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = pos === 1 ? '#ffd23e' : '#ffffff';
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.fillText(pos === 1 ? '🏆 YOU WIN!' : 'RACE FINISHED', VIEW.width / 2, 130);
    ctx.fillStyle = '#d7e3f4';
    ctx.font = '22px Arial, sans-serif';
    ctx.fillText(`You finished P${pos} of ${positions.length}  •  Total ${formatTime(raceTime)}  •  Best lap ${formatTime(bestLap)}`, VIEW.width / 2, 172);

    // Results table.
    const x0 = VIEW.width / 2 - 260;
    const y0 = 210;
    this.panel(ctx, x0, y0, 520, 40 + positions.length * 34);
    ctx.textAlign = 'left';
    positions.forEach((car, i) => {
      const y = y0 + 34 + i * 34;
      const isPlayer = car === player;
      ctx.fillStyle = car.def.color;
      ctx.fillRect(x0 + 18, y - 12, 14, 14);
      ctx.fillStyle = isPlayer ? '#ffd23e' : '#ffffff';
      ctx.font = (isPlayer ? 'bold ' : '') + '18px Arial, sans-serif';
      ctx.fillText(`${i + 1}. ${car.def.driver} — ${car.def.name}`, x0 + 44, y + 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9fb2d8';
      const leader = positions[0];
      const leaderDist = leader.finished ? leader.finishDist : leader.raceDist;
      const carDist = car.finished ? car.finishDist : car.raceDist;
      ctx.fillText(
        car.finished ? formatTime(car.finishTime) : `+${Math.max(0, (leaderDist - carDist) / 220).toFixed(1)}s`,
        x0 + 500,
        y + 2,
      );
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb2d8';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('Press R to race again  •  M for sound', VIEW.width / 2, y0 + 40 + positions.length * 34 + 34);
  }
}
