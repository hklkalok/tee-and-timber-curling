// All art is drawn in code: a lamplit timber club around a glossy pebbled
// sheet, granite stones with coloured caps and handles, two sweepers per
// delivery, and the polished brush trail they leave in the frost.
import { W, H, SHEET, CENTRE_Y, HACK_X, HOUSE_X, HOUSE_R, RING_RADII, CREST_X,
         NEAR_HOG_X, FAR_HOG_X, BACK_X, STONE_R, TEAMS, COL } from './config.js';
import { makeRng } from './random.js';
import { speedOf } from './physics.js';

const speckle = makeRng(987654);
const PEBBLES = Array.from({ length: 2600 }, () => ({
  x: SHEET.x + speckle() * SHEET.w, y: SHEET.y + speckle() * SHEET.h,
  r: 0.6 + speckle() * 1.7, a: 0.05 + speckle() * 0.16,
}));
const GRANITE = Array.from({ length: 46 }, () => {
  const a = speckle() * Math.PI * 2, r = Math.sqrt(speckle()) * (STONE_R - 3);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: 0.7 + speckle() * 1.3 };
});
const CROWD = Array.from({ length: 90 }, (_, i) => ({
  x: 70 + speckle() * (W - 140), y: i % 2 ? 66 + speckle() * 22 : H - 88 + speckle() * 20,
  c: speckle.pick(['#5a4632', '#31465a', '#6b3a3a', '#3c5a4a', '#77613c', '#4a3a5e']),
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRoom(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#22384a'); g.addColorStop(0.5, '#182a3a'); g.addColorStop(1, '#101e2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Timber wall planks and warm lantern glow at the corners.
  ctx.fillStyle = 'rgba(74,52,33,.5)';
  for (let x = 0; x < W; x += 64) ctx.fillRect(x, 0, 3, H);
  for (const [lx, ly] of [[70, 60], [W - 70, 60], [70, H - 60], [W - 70, H - 60]]) {
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 190);
    glow.addColorStop(0, `rgba(255,190,90,${0.34 + Math.sin(t * 2.1 + lx) * 0.04})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 190, ly - 190, 380, 380);
    ctx.fillStyle = '#f7c873'; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = COL.brass; ctx.lineWidth = 2; ctx.stroke();
  }
  // Spectators as a quiet row of heads behind the boards.
  for (const p of CROWD) {
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 7.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9b48f'; ctx.beginPath(); ctx.arc(p.x, p.y - 2, 4.6, 0, 7); ctx.fill();
  }
}

export function drawSheet(ctx) {
  // Boards around the ice.
  ctx.fillStyle = COL.timberDark;
  rr(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.w + 32, SHEET.h + 32, 18); ctx.fill();
  ctx.fillStyle = COL.timber;
  rr(ctx, SHEET.x - 10, SHEET.y - 10, SHEET.w + 20, SHEET.h + 20, 14); ctx.fill();
  // Ice: cool gradient, pebbled grain, long glossy streaks.
  const g = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  g.addColorStop(0, COL.iceTop); g.addColorStop(0.55, COL.iceMid); g.addColorStop(1, COL.iceLow);
  ctx.fillStyle = g;
  rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); ctx.fill();
  ctx.save(); rr(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); ctx.clip();
  for (const p of PEBBLES) {
    ctx.fillStyle = `rgba(255,255,255,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 7; i++) {
    const y = SHEET.y + 40 + i * 68;
    const streak = ctx.createLinearGradient(SHEET.x, y, SHEET.x + SHEET.w, y + 90);
    streak.addColorStop(0, 'rgba(255,255,255,0)');
    streak.addColorStop(0.5, 'rgba(255,255,255,.20)');
    streak.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = streak;
    ctx.beginPath();
    ctx.moveTo(SHEET.x, y + 60); ctx.lineTo(SHEET.x + SHEET.w, y - 30);
    ctx.lineTo(SHEET.x + SHEET.w, y + 26); ctx.lineTo(SHEET.x, y + 116);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  drawCrest(ctx);
  drawHouse(ctx);
  drawLines(ctx);
  ctx.restore();
}

// The club crest frozen under the ice at mid-sheet, worn pale by seasons
// of stones passing over it.
function drawCrest(ctx) {
  ctx.save();
  ctx.translate(CREST_X, CENTRE_Y);
  ctx.strokeStyle = 'rgba(43,94,167,.20)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(192,57,43,.16)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 72, 0, 7); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,36,47,.20)';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('T & T', 0, 4);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('EST · 1962', 0, 32);
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = ['#2b5ea7', '#f4f8fb', '#c0392b', '#f4f8fb'];
  RING_RADII.forEach((r, i) => {
    ctx.fillStyle = rings[i];
    ctx.beginPath(); ctx.arc(HOUSE_X, CENTRE_Y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(23,36,47,.28)'; ctx.lineWidth = 1.6; ctx.stroke();
  });
  // Frosty sheen across the rings so they sit in the ice, not on it.
  const sheen = ctx.createRadialGradient(HOUSE_X - 50, CENTRE_Y - 60, 10, HOUSE_X, CENTRE_Y, HOUSE_R);
  sheen.addColorStop(0, 'rgba(255,255,255,.34)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath(); ctx.arc(HOUSE_X, CENTRE_Y, HOUSE_R, 0, 7); ctx.fill();
  ctx.fillStyle = COL.ink;
  ctx.beginPath(); ctx.arc(HOUSE_X, CENTRE_Y, 3.4, 0, 7); ctx.fill();
}

function drawLines(ctx) {
  ctx.lineWidth = 2.4;
  // Centre line the length of the sheet.
  ctx.strokeStyle = 'rgba(43,94,167,.5)';
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, CENTRE_Y); ctx.lineTo(SHEET.x + SHEET.w - 8, CENTRE_Y); ctx.stroke();
  // Hog lines, tee line, back line.
  for (const [x, colour, width] of [[NEAR_HOG_X, COL.lineRed, 7], [FAR_HOG_X, COL.lineRed, 7],
                                    [HOUSE_X, COL.lineInk, 3], [BACK_X, COL.lineInk, 3]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + 4); ctx.lineTo(x, SHEET.y + SHEET.h - 4); ctx.stroke();
  }
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(23,36,47,.6)';
  ctx.fillText('HOG LINE', NEAR_HOG_X + 10, SHEET.y + 22);
  ctx.fillText('HOG LINE', FAR_HOG_X + 10, SHEET.y + 22);
  ctx.textAlign = 'right';
  ctx.fillText('BACK LINE', BACK_X - 8, SHEET.y + SHEET.h - 12);
  ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK_X - 8, CENTRE_Y + 52);
  // The hack: a steel plate with two rubber footholds set in the ice.
  ctx.fillStyle = 'rgba(90,104,114,.55)';
  rr(ctx, HACK_X - 34, CENTRE_Y - 30, 48, 60, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(23,36,47,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  for (const dy of [-16, 16]) {
    ctx.fillStyle = '#2c2c30';
    rr(ctx, HACK_X - 26, CENTRE_Y + dy - 6, 34, 12, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(HACK_X - 22, CENTRE_Y + dy - 4, 26, 3);
  }
  // Delivery marks at the far end, for symmetry.
  ctx.fillStyle = 'rgba(23,36,47,.35)';
  ctx.beginPath(); ctx.arc(SHEET.x + SHEET.w - 44, CENTRE_Y, 4, 0, 7); ctx.fill();
}

export function drawTrail(ctx, trail) {
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Wide frosty polish, then a bright centre where the brushes worked.
  for (const [width, style] of [[48, 'rgba(170,216,238,.34)'], [31, 'rgba(225,246,253,.42)'],
                                [13, 'rgba(255,255,255,.62)']]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath();
    trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  // Brush strokes across the polish, angled like broom heads at work —
  // kept soft so the trail reads as polished ice, not a ladder.
  ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 4;
  for (let i = 3; i < trail.length; i += 3) {
    const p = trail[i], q = trail[i - 3];
    const a = Math.atan2(p.y - q.y, p.x - q.x) + Math.PI / 2.6;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(a) * 15, p.y - Math.sin(a) * 15);
    ctx.lineTo(p.x + Math.cos(a) * 15, p.y + Math.sin(a) * 15);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStone(ctx, s, highlighted) {
  ctx.save(); ctx.translate(s.x, s.y);
  // Contact shadow, soft and offset away from the lanterns.
  ctx.fillStyle = 'rgba(18,34,48,.34)';
  ctx.beginPath(); ctx.ellipse(4, 7, STONE_R + 2, STONE_R - 3, 0, 0, 7); ctx.fill();
  // Granite body with a polished rim.
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R);
  body.addColorStop(0, '#e8ecee'); body.addColorStop(0.55, '#aeb8bd'); body.addColorStop(1, '#6e7a80');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,52,60,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(70,84,92,.5)';
  for (const g of GRANITE) { ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 7); ctx.fill(); }
  // Coloured cap and the handle, turning with the stone.
  const team = TEAMS[s.team];
  ctx.rotate(s.angle);
  const cap = ctx.createRadialGradient(-4, -5, 2, 0, 0, 11.5);
  cap.addColorStop(0, team.capLight); cap.addColorStop(0.6, team.cap); cap.addColorStop(1, team.capDark);
  ctx.fillStyle = cap;
  ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = '#3a3f44'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -6.5, 8, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-8, -1.4); ctx.quadraticCurveTo(0, -7.6, 8, -1.4); ctx.stroke();
  ctx.restore();
  if (highlighted) {
    ctx.strokeStyle = 'rgba(255,215,110,.95)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// One sweeper seen from above: coat, scarf, head, and a broom working the
// ice ahead of the stone. `phase` drives the scrubbing stroke.
export function drawSweeper(ctx, x, y, teamKey, facing, phase, working) {
  const team = TEAMS[teamKey];
  ctx.save(); ctx.translate(x, y); ctx.rotate(facing);
  ctx.fillStyle = 'rgba(18,34,48,.3)';
  ctx.beginPath(); ctx.ellipse(3, 6, 17, 12, 0, 0, 7); ctx.fill();
  const scrub = working ? Math.sin(phase) * 12 : 2;
  // Boots trailing behind, mid-stride on the ice.
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.ellipse(-15, -8 + scrub * 0.3, 7, 4.6, 0.3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-15, 8 - scrub * 0.3, 7, 4.6, -0.3, 0, 7); ctx.fill();
  // Broom: shaft from the hands, head scrubbing across the line.
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(34, scrub); ctx.stroke();
  ctx.save(); ctx.translate(38, scrub); ctx.rotate(0.45);
  ctx.fillStyle = '#2f6f6a'; rr(ctx, -5.5, -18, 11, 36, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = -15; i <= 15; i += 5) ctx.fillRect(-4, i, 8, 2);
  ctx.restore();
  // Round coat seen from above, scarf ring at the neck.
  const coat = ctx.createRadialGradient(-4, -5, 3, 0, 0, 16);
  coat.addColorStop(0, team.coat); coat.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = team.coat;
  ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, 7); ctx.fill();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = team.scarf; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(1, 0, 9.6, 0, 7); ctx.stroke();
  // Head with a club cap, brim toward the stone.
  ctx.fillStyle = '#e3b98d';
  ctx.beginPath(); ctx.arc(1, 0, 7.6, 0, 7); ctx.fill();
  ctx.fillStyle = team.cap;
  ctx.beginPath(); ctx.arc(-0.5, 0, 7.6, Math.PI * 0.5, Math.PI * 1.55); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8, 0, 4.6, 6.4, 0, 0, 7); ctx.fill();
  // Arms reaching to the shaft, gloves at the grips.
  ctx.strokeStyle = team.coat; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(9, -9); ctx.lineTo(25, scrub * 0.6 - 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 9); ctx.lineTo(17, scrub * 0.4 + 3); ctx.stroke();
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(25, scrub * 0.6 - 3, 3.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(17, scrub * 0.4 + 3, 3.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.colour.replace('A', String(Math.max(0, p.life)));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
}

export function drawAimGuide(ctx, guide, spin) {
  if (!guide || guide.points.length < 2) return;
  ctx.save();
  guide.points.forEach((p, i) => {
    const fade = 1 - i / guide.points.length;
    ctx.fillStyle = `rgba(23,36,47,${0.14 + fade * 0.4})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
  });
  // Resting ghost where the weight dies, with the turn arrow beside it.
  ctx.strokeStyle = 'rgba(198,47,59,.85)'; ctx.lineWidth = 2.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.arc(guide.rest.x, guide.rest.y, STONE_R, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  if (spin !== 0) {
    const dir = Math.sign(spin);
    ctx.strokeStyle = 'rgba(23,36,47,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(guide.rest.x, guide.rest.y + dir * 34, 15, dir > 0 ? -2.4 : 0.7, dir > 0 ? -0.7 : 2.4, dir < 0);
    ctx.stroke();
  }
  ctx.restore();
}

export { rr, speedOf };
