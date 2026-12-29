// Fixed poses for the club photograph album (?shot=cover and friends).
// Each one is a real game state, dressed by hand: both colours on the
// sheet, a swept polish down the ice, and the chalk up to date.
import { CENTRE_Y, HACK_X, HOUSE_X } from './config.js';
import { makeStone } from './physics.js';

function place(game, list) {
  game.stones = list.map(([team, x, y, angle = 0]) => {
    const s = makeStone(team, x, y); s.angle = angle; return s;
  });
}

function polish(game, fromX, toX, bend, endOffset = 0) {
  game.trail = [];
  for (let i = 0; i <= 44; i++) {
    const k = i / 44;
    game.trail.push({
      x: fromX + (toX - fromX) * k,
      y: CENTRE_Y + Math.sin(k * Math.PI) * bend * (1 - k) + k * k * endOffset,
    });
  }
}

export function applyShot(game, name) {
  game.paused = false;
  if (name === 'cover') {
    // Third end, hammer with you, your stone running into a busy house
    // with both sweepers down and the brush trail shining behind it.
    game.end = 3; game.hammer = 'you';
    game.score = { you: 3, rival: 2 };
    game.endScores = [{ you: 2, rival: 0 }, { you: 1, rival: 2 }, null, null, null];
    game.thrown = { you: 5, rival: 5 };
    place(game, [
      ['rival', HOUSE_X - 14, CENTRE_Y - 30, 0.6],
      ['you', HOUSE_X + 42, CENTRE_Y + 38, 2.1],
      ['rival', HOUSE_X + 78, CENTRE_Y - 66, 1.2],
      ['you', HOUSE_X - 88, CENTRE_Y + 58, 4.0],
      ['rival', HOUSE_X - 208, CENTRE_Y - 18, 2.8],
      ['you', HOUSE_X - 292, CENTRE_Y + 74, 0.2],
    ]);
    const runner = makeStone('you', 664, CENTRE_Y + 40);
    runner.vx = 132; runner.vy = -18; runner.spin = 1; runner.delivered = true; runner.angle = 1.4;
    game.stones.push(runner);
    game.moving = runner;
    game.phase = 'sliding';
    game.sweeping = true;
    game.frozen = true;
    polish(game, HACK_X + 30, 664, 52, 40);
    game.commentary = 'Sweepers down — carrying it past the guard toward shot rock.';
  } else if (name === 'aim') {
    // Second end, reading the line: dotted guide bending with the turn,
    // weight chalked at draw, guards from both clubs in front.
    game.end = 2; game.hammer = 'rival';
    game.score = { you: 2, rival: 0 };
    game.endScores = [{ you: 2, rival: 0 }, null, null, null, null];
    game.thrown = { you: 2, rival: 3 };
    place(game, [
      ['rival', HOUSE_X - 30, CENTRE_Y + 22, 1.0],
      ['you', HOUSE_X + 58, CENTRE_Y - 44, 3.3],
      ['rival', HOUSE_X - 226, CENTRE_Y - 8, 0.4],
      ['you', HOUSE_X - 318, CENTRE_Y + 58, 2.2],
      ['rival', HOUSE_X + 96, CENTRE_Y + 72, 5.1],
    ]);
    game.phase = 'aim';
    game.spin = 1.5;
    game.aimPower = 46;
    game.aimAt(HOUSE_X - 96, CENTRE_Y - 58);
    polish(game, HACK_X + 30, HOUSE_X - 226, -30);
    game.commentary = 'In-turn draw, around the guard, to sit on the button.';
  } else if (name === 'end') {
    // End three scored: your two counters ringed in the house, chalk up.
    game.end = 3; game.hammer = 'rival';
    game.score = { you: 5, rival: 2 };
    game.endScores = [{ you: 2, rival: 0 }, { you: 1, rival: 2 }, { you: 2, rival: 0 }, null, null];
    game.thrown = { you: 6, rival: 6 };
    place(game, [
      ['you', HOUSE_X - 12, CENTRE_Y - 20, 0.8],
      ['you', HOUSE_X + 38, CENTRE_Y + 30, 2.6],
      ['rival', HOUSE_X + 84, CENTRE_Y - 58, 1.5],
      ['rival', HOUSE_X - 96, CENTRE_Y + 64, 4.4],
      ['you', HOUSE_X - 214, CENTRE_Y - 24, 0.1],
      ['rival', HOUSE_X - 302, CENTRE_Y + 52, 3.0],
    ]);
    game.phase = 'endCard';
    game.message = 'You take 2';
    game.endHeadline = 'You take 2';
    game.endDetail = 'Shot rock decided it — 2 points on the chalk.';
    polish(game, HACK_X + 30, HOUSE_X - 40, 36);
    game.commentary = 'Two counters in the house.';
  } else if (name === 'win') {
    // Full time: kettle won, confetti over the house, final chalk showing.
    game.end = 4; game.hammer = 'you';
    game.score = { you: 7, rival: 4 };
    game.endScores = [{ you: 2, rival: 0 }, { you: 1, rival: 2 },
                      { you: 2, rival: 0 }, { you: 2, rival: 2 }, null];
    game.thrown = { you: 6, rival: 6 };
    place(game, [
      ['you', HOUSE_X - 8, CENTRE_Y - 14, 1.9],
      ['rival', HOUSE_X + 52, CENTRE_Y + 42, 0.5],
      ['you', HOUSE_X + 92, CENTRE_Y - 52, 3.8],
      ['rival', HOUSE_X - 104, CENTRE_Y + 58, 2.4],
      ['you', HOUSE_X - 228, CENTRE_Y - 30, 5.4],
      ['rival', HOUSE_X - 330, CENTRE_Y + 66, 1.1],
    ]);
    game.phase = 'result';
    game.message = 'The Kettle Is Yours!';
    game.winner = 'you';
    game.endDetail = 'Four ends of nerve and polish — the brass kettle stays at Tee & Timber.';
    polish(game, HACK_X + 30, HOUSE_X - 30, 40);
    game.celebrate();
    game.commentary = 'Full time at the club.';
  } else {
    return false;
  }
  return true;
}
