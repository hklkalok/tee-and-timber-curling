// Stone physics on a flat sheet: pebble friction, late curl from the turn
// put on at release, and elastic granite collisions. Sweeping polishes the
// ice ahead of the stone, so it runs farther and holds its line.
import { SHEET, BACK_X, FAR_HOG_X, STONE_R, FRICTION, SWEPT_FRICTION, RESTITUTION } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, live: true, delivered: false, touched: false };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Curl grows as the stone slows: the turn bites hardest near the house,
// which is exactly where a skip wants the bend.
function curlAccel(s, sweeping) {
  const sp = speedOf(s);
  if (sp < 4 || s.spin === 0) return [0, 0];
  const bite = 26 / (1 + sp / 95);
  const a = s.spin * bite * (sweeping ? 0.42 : 1);
  return [(-s.vy / sp) * a, (s.vx / sp) * a];   // right of travel for +spin
}

export function stepStone(s, dt, sweeping) {
  const sp = speedOf(s);
  if (sp === 0) return;
  const [cx, cy] = curlAccel(s, sweeping);
  s.vx += cx * dt; s.vy += cy * dt;
  const fric = sweeping ? SWEPT_FRICTION : FRICTION;
  const ns = Math.max(0, speedOf(s) - fric * dt);
  if (ns === 0) { s.vx = 0; s.vy = 0; return; }
  const k = ns / speedOf(s);
  s.vx *= k; s.vy *= k;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.angle += s.spin * dt * 0.9 + sp * dt * 0.004;
}

// Equal-mass elastic exchange along the line of centres, with a whisper of
// energy lost to the clack. Returns impact strength, or 0 for no contact.
export function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy, min = STONE_R * 2;
  if (d2 >= min * min || d2 === 0) return 0;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
  const push = (min - d) / 2 + 0.05;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const impulse = rel * (1 + RESTITUTION) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.touched = b.touched = true;
  // A struck stone picks up a little turn of its own.
  b.spin += (a.spin * 0.25) + ((a.vy * nx - a.vx * ny) > 0 ? 0.12 : -0.12);
  return rel;
}

// Stones that leave the sheet, cross the back line, or (for the delivered
// stone, untouched) stop short of the far hog line are taken out of play.
export function outOfPlay(s) {
  if (s.x > BACK_X + STONE_R) return 'through the house';
  if (s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6) return 'off the side';
  if (s.x < SHEET.x - 10) return 'back past the hack';
  if (s.delivered && !s.touched && speedOf(s) === 0 && s.x < FAR_HOG_X) return 'short of the hog line';
  return null;
}

// Forward-simulate a lone stone for the aim guide: where the line bends and
// where the weight dies. No collisions — reading those is the player's job.
export function predictPath(x, y, angle, power, spin) {
  const ghost = makeStone('you', x, y);
  const v = launchSpeed(power);
  ghost.vx = Math.cos(angle) * v; ghost.vy = Math.sin(angle) * v;
  ghost.spin = spin;
  const points = [];
  for (let i = 0; i < 900 && speedOf(ghost) > 0; i++) {
    stepStone(ghost, 1 / 60, false);
    if (i % 9 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > BACK_X + 40) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y } };
}

// Power 0..100 maps to release speed. Measured on this sheet: a guard
// dies near 24, a draw to the button wants about 44, and a firm takeout
// lives up near 78. Sweeping stretches every one of those numbers.
export function launchSpeed(power) { return 168 + (power / 100) * 292; }
export function powerForSpeed(v) { return Math.max(0, Math.min(100, (v - 168) / 292 * 100)); }

// Speed that dies exactly `dist` away on unswept ice.
export function drawSpeed(dist) { return Math.sqrt(2 * FRICTION * Math.max(0, dist)); }
