// Boot and frame loop: draw the room, the sheet, the trail, the stones,
// the sweepers, then the chalk. A ?shot= pose freezes play for a photograph
// but keeps the lanterns and brooms alive.
import { W, H, CENTRE_Y, HACK_X } from './config.js';
import { makeRng, seedFromUrl } from './random.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { drawRoom, drawSheet, drawTrail, drawStone, drawSweeper,
         drawParticles, drawAimGuide } from './render.js';
import { drawTopBar, drawBottomBar, drawControlsHint, drawTitle,
         drawEndCard, drawResultCard, drawPaused } from './hud.js';
import { shotRock } from './rival.js';
import { speedOf } from './physics.js';

const canvas = document.getElementById('sheet');
const ctx = canvas.getContext('2d');
const game = new Game(makeRng(seedFromUrl()));
attachInput(canvas, game);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const posed = shot ? applyShot(game, shot) : false;
if (posed) window.__shotReady = true;
window.__teeTimber = { game, state: game, summary: () => game.summary() };

function drawSweepers() {
  const m = game.moving;
  const showRunner = m && m.live && (speedOf(m) > 8 || game.frozen);
  if (game.phase === 'sliding' && showRunner) {
    const facing = Math.atan2(m.vy, m.vx);
    const working = game.sweeping;
    const phase = game.time * (working ? 17 : 5);
    for (const side of [-1, 1]) {
      const px = m.x + 30 - Math.sin(facing) * side * 47;
      const py = m.y - Math.cos(facing) * side * 47 + 6;
      drawSweeper(ctx, px, py, m.team, facing + side * 0.22, phase + side * 2.2, working);
    }
    return;
  }
  if (game.phase === 'aim' || game.phase === 'charging') {
    // Your sweepers wait either side of the hack, brooms ready; the skip
    // stands in the house with the broom up as a target.
    drawSweeper(ctx, HACK_X + 66, CENTRE_Y - 58, 'you', 0.15, game.time * 2, false);
    drawSweeper(ctx, HACK_X + 66, CENTRE_Y + 58, 'you', -0.15, game.time * 2 + 2, false);
    drawSweeper(ctx, game.aimPoint.x + 44, game.aimPoint.y - 40, 'you', Math.PI * 0.9, 0, false);
    // The stone on the hack, handle set for the turn chosen.
    drawStone(ctx, { team: 'you', x: HACK_X, y: CENTRE_Y, angle: -game.spin * 0.5 }, true);
  }
  if (game.phase === 'rivalWait') {
    drawSweeper(ctx, HACK_X + 66, CENTRE_Y - 58, 'rival', 0.15, game.time * 2, false);
    drawSweeper(ctx, HACK_X + 66, CENTRE_Y + 58, 'rival', -0.15, game.time * 2 + 2, false);
    drawStone(ctx, { team: 'rival', x: HACK_X, y: CENTRE_Y, angle: 0.6 }, true);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) game.update(dt);
  else { game.time += dt; game.updateParticles(dt); }

  drawRoom(ctx, game.time);
  drawSheet(ctx);
  drawTrail(ctx, game.trail);
  if (game.phase === 'aim' || game.phase === 'charging') {
    drawAimGuide(ctx, game.guide(), game.spin);
  }
  const shotStone = shotRock(game.stones.filter((s) => s.live));
  for (const s of game.stones) {
    if (s.live) drawStone(ctx, s, s === shotStone && game.phase !== 'title');
  }
  drawSweepers();
  drawParticles(ctx, game.particles);
  drawTopBar(ctx, game);
  drawBottomBar(ctx, game);
  drawControlsHint(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'endCard') drawEndCard(ctx, game);
  if (game.phase === 'result') drawResultCard(ctx, game);
  if (game.paused) drawPaused(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { W, H };
