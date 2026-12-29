// The Frost & Fir skip reads the house the way a club skip does: if your
// stone is counting and reachable, hit it; if theirs is shot, guard it;
// otherwise draw to the button and let the curl do the work. Weight and
// line carry a human wobble, wider when the shot is ambitious.
import { HOUSE_X, CENTRE_Y, HACK_X, HOUSE_R } from './config.js';
import { drawSpeed, powerForSpeed } from './physics.js';

export function distToButton(s) { return Math.hypot(s.x - HOUSE_X, s.y - CENTRE_Y); }

export function shotRock(stones) {
  let best = null;
  for (const s of stones) {
    if (!s.live || distToButton(s) > HOUSE_R) continue;
    if (!best || distToButton(s) < distToButton(best)) best = s;
  }
  return best;
}

// Returns { angle, power, spin, call } for the rival's next delivery.
export function chooseRivalShot(state, rng) {
  const stones = state.stones.filter((s) => s.live);
  const shot = shotRock(stones);
  const mine = stones.filter((s) => s.team === 'rival');
  const theirs = stones.filter((s) => s.team === 'you');
  const lastStone = state.thrown.rival === state.stonesPerEnd - 1;
  let target, pace, call;

  if (shot && shot.team === 'you' && shot.x > HOUSE_X - 120) {
    // Takeout: strike it full and roll a touch toward the button.
    target = { x: shot.x, y: shot.y };
    pace = 1.34; call = 'takeout';
  } else if (shot && shot.team === 'rival' && theirs.length > 0 && !lastStone) {
    // Guard the shot stone, centre line, a stone's width in front.
    target = { x: shot.x - 118, y: (shot.y + CENTRE_Y) / 2 };
    pace = 1.0; call = 'guard';
  } else if (mine.length === 0 && theirs.length === 0) {
    target = { x: HOUSE_X - 26, y: CENTRE_Y + rng.range(-34, 34) };
    pace = 1.0; call = 'draw';
  } else {
    // Draw around whatever is sitting there, favouring the open side.
    const openSide = stones.some((s) => s.y < CENTRE_Y - 30 && Math.abs(s.x - HOUSE_X) < 90) ? 1 : -1;
    target = { x: HOUSE_X + rng.range(-18, 22), y: CENTRE_Y + openSide * rng.range(18, 52) };
    pace = 1.02; call = 'draw';
  }

  const spin = rng.pick([-1.4, -1, 1, 1.4]);
  const dist = Math.hypot(target.x - HACK_X, target.y - CENTRE_Y);
  const speed = drawSpeed(dist) * pace * (1 + rng.bell(call === 'takeout' ? 0.036 : 0.03));
  // Aim off for the bend: a full draw drifts about 70px toward its turn,
  // most of it late; a firmer takeout holds its line and drifts less.
  const curlDrift = spin * 68 / pace;
  const aimY = target.y - curlDrift + rng.bell(call === 'takeout' ? 10 : 14);
  const angle = Math.atan2(aimY - CENTRE_Y, target.x - HACK_X);
  return { angle, power: powerForSpeed(speed), spin, call };
}

// A one-line read of the house for the commentary strip.
export function readHouse(state) {
  const shot = shotRock(state.stones.filter((s) => s.live));
  if (!shot) return 'House is empty — first stone sets the terms.';
  const who = shot.team === 'you' ? 'Your stone is shot rock' : 'Frost & Fir hold shot rock';
  return `${who}, ${Math.round(distToButton(shot))} from the button.`;
}
