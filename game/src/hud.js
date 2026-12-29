// The scoreboard furniture: end, hammer and score across the top where a
// club would chalk them, weight and turn meters along the bottom boards,
// and the title / end / result cards that sit over the sheet.
import { W, H, TEAMS, COL, STONE_R } from './config.js';
import { rr } from './render.js';

function panel(ctx, x, y, w, h, fill = 'rgba(16,30,42,.92)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawHammer(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6); ctx.scale(scale, scale);
  ctx.fillStyle = '#8a6a42'; ctx.fillRect(-2.4, -2, 4.8, 24);
  ctx.fillStyle = '#d8dee2'; rr(ctx, -13, -13, 26, 12, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(23,36,47,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = COL.brass; ctx.fillRect(-13, -6, 26, 3);
  ctx.restore();
}

function stonePips(ctx, x, y, thrown, total, teamKey) {
  for (let i = 0; i < total; i++) {
    ctx.beginPath(); ctx.arc(x + i * 17, y, 6, 0, 7);
    if (i < thrown) { ctx.fillStyle = 'rgba(246,236,216,.22)'; ctx.fill(); }
    else {
      ctx.fillStyle = TEAMS[teamKey].cap; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
}

export function drawTopBar(ctx, s) {
  panel(ctx, 34, 12, W - 68, 74);
  ctx.textAlign = 'left'; ctx.fillStyle = COL.paper;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('TEE & TIMBER', 56, 44);
  ctx.font = '600 13.5px Georgia, serif'; ctx.fillStyle = COL.brassLight;
  ctx.fillText('CURLING CLUB · CLUB NIGHT FINAL', 57, 67);

  // End and hammer, centre stage.
  ctx.textAlign = 'center';
  ctx.fillStyle = COL.paper; ctx.font = '700 27px Georgia, serif';
  ctx.fillText(`END ${s.end} OF ${s.endsTotal}`, W / 2, 45);
  const hammerTeam = TEAMS[s.hammer];
  drawHammer(ctx, W / 2 - 118, 58, 0.95);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = hammerTeam.capLight;
  ctx.fillText(`HAMMER: ${s.hammer === 'you' ? 'YOU' : 'RIVAL'}`, W / 2 + 14, 70);

  // Score, big enough to read from the far boards.
  ctx.textAlign = 'right';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = TEAMS.you.capLight;
  ctx.fillText(`YOU ${s.score.you}`, W - 256, 50);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246,236,216,.65)'; ctx.fillText('—', W - 228, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.rival.capLight;
  ctx.fillText(`${s.score.rival} RIVAL`, W - 56, 50);
  // End-by-end chalk.
  ctx.font = '600 13px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.8)';
  const chalk = s.endScores.slice(0, s.endsTotal).map((e, i) =>
    e ? `E${i + 1} ${e.you}-${e.rival}` : `E${i + 1} ·`).join('   ');
  ctx.fillText(chalk, W - 56, 72);
}

export function drawBottomBar(ctx, s) {
  panel(ctx, 34, H - 86, W - 68, 72);
  ctx.textAlign = 'left';
  // Whose stone, and how many are left in the rack.
  ctx.font = '700 17px Georgia, serif'; ctx.fillStyle = COL.paper;
  const turn = s.phase === 'aim' || s.phase === 'charging' ? 'Your stone — set the line'
    : s.phase === 'sliding' ? (s.sweeping ? 'SWEEP! Brushes down!' : 'Stone away… sweep to carry it')
    : s.phase === 'rivalWait' ? 'Frost & Fir skip is reading the house…'
    : s.message;
  ctx.fillText(turn, 56, H - 60);
  ctx.font = '600 13px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.75)';
  ctx.fillText(s.commentary, 56, H - 38);
  ctx.font = '600 11px Georgia, serif';
  ctx.fillText('YOUR STONES', 56, H - 20);
  stonePips(ctx, 142, H - 24, s.thrown.you, s.stonesPerEnd, 'you');
  // Rival rack mirrored on the right.
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(246,236,216,.75)';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText('FROST & FIR STONES LEFT', W - 56, H - 60);
  stonePips(ctx, W - 56 - (s.stonesPerEnd - 1) * 17, H - 36, s.thrown.rival, s.stonesPerEnd, 'rival');

  drawMeters(ctx, s);
}

function drawMeters(ctx, s) {
  const x = W / 2 - 210, y = H - 72, w = 420;
  // Weight meter with the draw / takeout landmarks chalked on.
  ctx.textAlign = 'left'; ctx.font = '700 12px Georgia, serif'; ctx.fillStyle = COL.brassLight;
  ctx.fillText('WEIGHT', x, y - 4);
  ctx.fillStyle = 'rgba(246,236,216,.16)'; rr(ctx, x + 62, y - 15, w - 62, 14, 7); ctx.fill();
  const shown = s.phase === 'charging' ? s.power : s.aimPower;
  const grad = ctx.createLinearGradient(x + 62, 0, x + w, 0);
  grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.62, '#e8b34b'); grad.addColorStop(1, '#c62f3b');
  ctx.fillStyle = grad;
  rr(ctx, x + 62, y - 15, Math.max(8, (w - 62) * shown / 100), 14, 7); ctx.fill();
  ctx.fillStyle = 'rgba(246,236,216,.85)'; ctx.font = '600 11px Georgia, serif';
  for (const [mark, label] of [[24, 'guard'], [44, 'draw'], [78, 'takeout']]) {
    const mx = x + 62 + (w - 62) * mark / 100;
    ctx.fillRect(mx, y - 18, 2, 20);
    ctx.textAlign = 'center'; ctx.fillText(label, mx, y + 13);
  }
  ctx.textAlign = 'right'; ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = COL.paper;
  ctx.fillText(`${Math.round(shown)}`, x + w + 34, y - 3);
  // Turn (curl) meter: in-turn bends one way, out-turn the other.
  const ty = y + 30;
  ctx.textAlign = 'left'; ctx.font = '700 12px Georgia, serif'; ctx.fillStyle = COL.brassLight;
  ctx.fillText('TURN', x, ty + 4);
  ctx.fillStyle = 'rgba(246,236,216,.16)'; rr(ctx, x + 62, ty - 6, w - 62, 11, 5); ctx.fill();
  const mid = x + 62 + (w - 62) / 2;
  ctx.fillStyle = COL.paper; ctx.fillRect(mid - 1, ty - 9, 2, 17);
  const knob = mid + (s.spin / 2) * (w - 62) / 2;
  ctx.fillStyle = TEAMS.you.cap;
  ctx.beginPath(); ctx.arc(knob, ty, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = '600 11px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.8)';
  ctx.textAlign = 'center';
  ctx.fillText('◀ out-turn', x + 110, ty + 20);
  ctx.fillText('in-turn ▶', x + w - 48, ty + 20);
}

export function drawControlsHint(ctx, s) {
  if (s.phase === 'title') return;
  ctx.textAlign = 'center'; ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = 'rgba(246,236,216,.88)';
  const hint = s.phase === 'sliding'
    ? 'Hold SPACE or mouse — sweep hard to carry the stone and hold its line'
    : 'Mouse aims · A/D turn · hold SPACE to charge weight, release to deliver · P pause · R restart';
  ctx.fillText(hint, W / 2, H - 96);
}

// Cards for the end and the result sit left of centre, so the house and
// the stones that decided it stay in view beside the chalk.
function card(ctx, w, h, cx = W / 2) {
  const x = cx - w / 2, y = (H - h) / 2 - 18;
  ctx.fillStyle = 'rgba(10,20,30,.28)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 'rgba(18,34,48,.96)');
  return [x, y];
}

export function drawTitle(ctx, s) {
  const [x, y] = card(ctx, 640, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = COL.brassLight; ctx.font = '700 15px Georgia, serif';
  ctx.fillText('· CLUB NIGHT FINAL ·', W / 2, y + 48);
  ctx.fillStyle = COL.paper; ctx.font = '700 54px Georgia, serif';
  ctx.fillText('Tee & Timber', W / 2, y + 108);
  ctx.font = 'italic 600 21px Georgia, serif'; ctx.fillStyle = TEAMS.rival.capLight;
  ctx.fillText('against Frost & Fir, four ends for the brass kettle', W / 2, y + 142);
  ctx.font = '600 17px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.92)';
  const lines = [
    'Mouse sets the line. A / D put the turn on the handle.',
    'Hold SPACE to charge the weight, release to deliver.',
    'While it slides, hold SPACE again — sweep to carry it farther.',
    'Closest stone to the button scores the end. Winner takes the hammer.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, y + 188 + i * 30));
  ctx.fillStyle = COL.brass; rr(ctx, W / 2 - 150, y + 312, 300, 46, 23); ctx.fill();
  ctx.fillStyle = COL.ink; ctx.font = '700 19px Georgia, serif';
  ctx.fillText('PRESS ENTER TO PLAY', W / 2, y + 342);
  void x; void s;
}

export function drawEndCard(ctx, s) {
  const cx = 448;
  const [, y] = card(ctx, 560, 270, cx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COL.brassLight; ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`END ${s.end} COMPLETE`, cx, y + 46);
  ctx.fillStyle = COL.paper; ctx.font = '700 40px Georgia, serif';
  ctx.fillText(s.endHeadline, cx, y + 98);
  ctx.font = '600 18px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.92)';
  ctx.fillText(s.endDetail, cx, y + 138);
  ctx.font = '700 26px Georgia, serif';
  ctx.fillStyle = TEAMS.you.capLight; ctx.fillText(`YOU ${s.score.you}`, cx - 110, y + 190);
  ctx.fillStyle = TEAMS.rival.capLight; ctx.fillText(`${s.score.rival} RIVAL`, cx + 110, y + 190);
  drawHammer(ctx, cx - 196, y + 220, 0.9);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = COL.paper;
  ctx.fillText(`Hammer to ${s.hammer === 'you' ? 'you' : 'Frost & Fir'} next — ENTER`, cx + 16, y + 232);
}

export function drawResultCard(ctx, s) {
  const cx = 448;
  const [, y] = card(ctx, 600, 330, cx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COL.brassLight; ctx.font = '700 15px Georgia, serif';
  ctx.fillText(s.extraEnd ? 'EXTRA END DECIDES IT' : 'FULL TIME AT THE CLUB', cx, y + 48);
  ctx.fillStyle = COL.paper; ctx.font = '700 42px Georgia, serif';
  ctx.fillText(s.winner === 'you' ? 'The Kettle Is Yours!' : 'Frost & Fir Take It', cx, y + 106);
  ctx.font = '700 34px Georgia, serif';
  ctx.fillStyle = TEAMS.you.capLight; ctx.fillText(`YOU ${s.score.you}`, cx - 130, y + 164);
  ctx.fillStyle = 'rgba(246,236,216,.6)'; ctx.fillText('—', cx, y + 164);
  ctx.fillStyle = TEAMS.rival.capLight; ctx.fillText(`${s.score.rival} RIVAL`, cx + 130, y + 164);
  ctx.font = '600 15.5px Georgia, serif'; ctx.fillStyle = 'rgba(246,236,216,.92)';
  ctx.fillText(s.endDetail, cx, y + 204);
  const chalk = s.endScores.map((e, i) => e ? `E${i + 1} ${e.you}-${e.rival}` : '').filter(Boolean).join('   ');
  ctx.fillText(chalk, cx, y + 236);
  ctx.fillStyle = COL.brass; rr(ctx, cx - 150, y + 258, 300, 44, 22); ctx.fill();
  ctx.fillStyle = COL.ink; ctx.font = '700 18px Georgia, serif';
  ctx.fillText('ENTER — PLAY AGAIN', cx, y + 287);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,20,30,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = COL.paper;
  ctx.font = '700 44px Georgia, serif'; ctx.fillText('Paused', W / 2, H / 2 - 8);
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('P to resume · R to restart the match · M for sound', W / 2, H / 2 + 32);
}

export { STONE_R };
