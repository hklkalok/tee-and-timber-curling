// Match flow for Tee & Timber: four ends, six stones a side, alternating
// deliveries with the hammer thrown last. This module owns the state and
// the rules; render.js and hud.js only look at it.
import { CENTRE_Y, HACK_X, HOUSE_X, HOUSE_R, ENDS, STONES_PER_END, TEAMS } from './config.js';
import { makeStone, stepStone, collide, outOfPlay, speedOf, launchSpeed, predictPath } from './physics.js';
import { chooseRivalShot, readHouse, distToButton } from './rival.js';
import { ClubAudio } from './audio.js';

export class Game {
  constructor(rng) {
    this.rng = rng;
    this.audio = new ClubAudio();
    this.resetMatch();
    this.phase = 'title';
    this.decorateTitle();
  }

  resetMatch() {
    this.end = 1;
    this.endsTotal = ENDS;
    this.stonesPerEnd = STONES_PER_END;
    this.score = { you: 0, rival: 0 };
    this.endScores = Array.from({ length: ENDS + 1 }, () => null);
    this.hammer = 'you';                    // home club throws last first
    this.extraEnd = false;
    this.winner = null;
    this.paused = false;
    this.time = 0;
    this.startEnd();
  }

  startEnd() {
    this.stones = [];
    this.thrown = { you: 0, rival: 0 };
    this.trail = [];
    this.particles = [];
    this.moving = null;
    this.sweeping = false;
    this.power = 0;
    this.aimPower = 45;                     // a touch over draw weight
    this.spin = 1;
    this.aimAngle = 0;
    this.aimPoint = { x: HOUSE_X, y: CENTRE_Y };
    this.message = '';
    this.commentary = 'First stone of the end sets the terms.';
    this.endHeadline = '';
    this.endDetail = '';
    this.rivalTimer = 0;
    this.settleTimer = 0;
    this.phase = this.nextTeam() === 'you' ? 'aim' : 'rivalWait';
    if (this.phase === 'rivalWait') this.rivalTimer = 1.4;
  }

  // A dressed sheet behind the title card: both colours in the house and a
  // swept polish down the centre, so the club looks alive before play.
  decorateTitle() {
    const spots = [
      ['you', HOUSE_X - 18, CENTRE_Y - 26], ['rival', HOUSE_X + 34, CENTRE_Y + 30],
      ['you', HOUSE_X + 66, CENTRE_Y - 58], ['rival', HOUSE_X - 74, CENTRE_Y + 44],
      ['rival', HOUSE_X - 196, CENTRE_Y - 12], ['you', HOUSE_X - 268, CENTRE_Y + 66],
    ];
    this.stones = spots.map(([team, x, y], i) => {
      const s = makeStone(team, x, y); s.angle = i * 1.1; return s;
    });
    this.trail = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      this.trail.push({ x: HACK_X + 60 + k * 560, y: CENTRE_Y + Math.sin(k * 2.4) * 26 * (1 - k) });
    }
    this.thrown = { you: 3, rival: 3 };
  }

  nextTeam() {
    const total = this.thrown.you + this.thrown.rival;
    if (total >= this.stonesPerEnd * 2) return null;
    const first = this.hammer === 'you' ? 'rival' : 'you';
    return total % 2 === 0 ? first : this.hammer;
  }

  startMatch() {
    this.audio.wake(); this.audio.click();
    this.resetMatch();
  }

  aimAt(x, y) {
    this.aimPoint = { x, y };
    this.aimAngle = Math.max(-0.32, Math.min(0.32, Math.atan2(y - CENTRE_Y, Math.max(60, x - HACK_X))));
  }

  guide() {
    if (this.phase !== 'aim' && this.phase !== 'charging') return null;
    const power = this.phase === 'charging' ? this.power : this.aimPower;
    return predictPath(HACK_X, CENTRE_Y, this.aimAngle, power, this.spin);
  }

  beginCharge() {
    if (this.phase !== 'aim' || this.paused) return;
    this.audio.wake();
    this.phase = 'charging';
    this.power = 6;
    this.chargeDir = 1;
  }

  releaseCharge() {
    if (this.phase !== 'charging') return;
    this.aimPower = this.power;
    this.deliver('you', this.aimAngle, this.power, this.spin);
  }

  deliver(team, angle, power, spin) {
    const s = makeStone(team, HACK_X, CENTRE_Y);
    const v = launchSpeed(power);
    s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v;
    s.spin = spin; s.delivered = true;
    this.stones.push(s);
    this.thrown[team]++;
    this.moving = s;
    this.trail = [{ x: s.x, y: s.y }];
    this.phase = 'sliding';
    this.settleTimer = 0;
    this.audio.release();
    this.commentary = team === 'you'
      ? `Away she goes — weight ${Math.round(power)}, ${spin > 0 ? 'in-turn' : spin < 0 ? 'out-turn' : 'no turn'}.`
      : `Frost & Fir deliver — ${this.rivalCall || 'draw'} weight.`;
  }

  update(dt) {
    this.time += dt;
    this.updateParticles(dt);
    if (this.paused || this.phase === 'title' || this.phase === 'endCard' || this.phase === 'result') {
      this.audio.setLevels(0, 0);
      return;
    }
    if (this.phase === 'charging') {
      this.power += this.chargeDir * dt * 58;
      if (this.power >= 100) { this.power = 100; this.chargeDir = -1; }
      if (this.power <= 4) { this.power = 4; this.chargeDir = 1; }
    }
    if (this.phase === 'rivalWait') {
      this.rivalTimer -= dt;
      if (this.rivalTimer <= 0) {
        const shot = chooseRivalShot(this, this.rng);
        this.rivalCall = shot.call;
        this.deliver('rival', shot.angle, shot.power, shot.spin);
      }
    }
    if (this.phase === 'sliding') this.updateSliding(dt);
    const sp = this.moving ? speedOf(this.moving) : 0;
    this.audio.setLevels(Math.min(0.5, sp / 700), this.sweeping && sp > 20 ? 0.16 : 0);
  }

  updateSliding(dt) {
    const steps = 3, h = dt / steps;
    for (let k = 0; k < steps; k++) {
      for (const s of this.stones) {
        if (s.live) stepStone(s, h, this.sweeping && s === this.moving);
      }
      for (let i = 0; i < this.stones.length; i++) {
        for (let j = i + 1; j < this.stones.length; j++) {
          const a = this.stones[i], b = this.stones[j];
          if (!a.live || !b.live) continue;
          const hit = collide(a, b);
          if (hit > 12) {
            this.audio.clack(hit);
            this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, 10, 'rgba(255,255,255,A)');
            this.commentary = hit > 150 ? 'A proper clack — granite on granite!'
              : 'Ticked it. The house reshuffles.';
          }
        }
      }
    }
    const m = this.moving;
    if (m && m.live && speedOf(m) > 6) {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(m.x - last.x, m.y - last.y) > 16) {
        this.trail.push({ x: m.x, y: m.y });
        if (this.trail.length > 90) this.trail.shift();
      }
      if (this.sweeping) {
        this.burst(m.x + 26, m.y + this.rng.range(-16, 16), 2, 'rgba(220,242,252,A)');
      }
    }
    // Retire stones that have left play.
    for (const s of this.stones) {
      if (!s.live) continue;
      const why = outOfPlay(s);
      if (why && (s !== m || speedOf(s) === 0 || s.x > HOUSE_X + HOUSE_R)) {
        s.live = false;
        this.burst(s.x, s.y, 14, 'rgba(200,230,245,A)');
        this.commentary = `${TEAMS[s.team].club} stone removed — ${why}.`;
      }
    }
    const anyMoving = this.stones.some((s) => s.live && speedOf(s) > 2.5);
    if (!anyMoving) {
      this.settleTimer += dt;
      if (this.settleTimer > 0.55) this.afterStone();
    } else this.settleTimer = 0;
  }

  afterStone() {
    for (const s of this.stones) { s.vx = 0; s.vy = 0; s.delivered = false; }
    this.moving = null;
    this.sweeping = false;
    const next = this.nextTeam();
    if (!next) { this.scoreEnd(); return; }
    this.commentary = readHouse(this);
    if (next === 'you') {
      this.phase = 'aim';
      this.message = 'Your stone';
    } else {
      this.phase = 'rivalWait';
      this.rivalTimer = 1.5;
    }
  }

  // Only one team scores: count its stones nearer the button than the
  // opposition's best, all inside the house.
  scoreEnd() {
    const counting = this.stones.filter((s) => s.live && distToButton(s) <= HOUSE_R + 4)
      .sort((a, b) => distToButton(a) - distToButton(b));
    let gained = { you: 0, rival: 0 };
    if (counting.length) {
      const winner = counting[0].team;
      const oppBest = counting.find((s) => s.team !== winner);
      const limit = oppBest ? distToButton(oppBest) : Infinity;
      gained[winner] = counting.filter((s) => s.team === winner && distToButton(s) < limit).length;
    }
    this.score.you += gained.you;
    this.score.rival += gained.rival;
    this.endScores[this.end - 1] = { ...gained };
    const blank = gained.you === 0 && gained.rival === 0;
    this.endHeadline = blank ? 'Blank End'
      : gained.you ? `You take ${gained.you}` : `Frost & Fir take ${gained.rival}`;
    this.endDetail = blank
      ? 'No stone counted. The hammer stays where it is.'
      : `Shot rock decided it — ${gained.you || gained.rival} point${(gained.you || gained.rival) > 1 ? 's' : ''} on the chalk.`;
    // Hammer passes to the team that did not score; a blank keeps it.
    if (!blank) this.hammer = gained.you ? 'rival' : 'you';
    this.message = this.endHeadline;
    this.commentary = this.endDetail;
    this.audio.chime(gained.you > 0);
    if (this.end >= this.endsTotal) {
      if (this.score.you === this.score.rival && !this.extraEnd) {
        this.extraEnd = true;
        this.endsTotal = this.end + 1;
        this.endHeadline = 'Level! Extra End';
        this.endDetail = 'All square after four. One more end for the kettle.';
        this.phase = 'endCard';
      } else {
        this.winner = this.score.you > this.score.rival ? 'you' : 'rival';
        this.endDetail = this.winner === 'you'
          ? 'Four ends of nerve and polish — the brass kettle stays at Tee & Timber.'
          : 'A fine match, decided late. The kettle travels to Frost & Fir this week.';
        this.phase = 'result';
        if (this.winner === 'you') this.audio.fanfare();
        this.celebrate();
      }
    } else {
      this.phase = 'endCard';
    }
  }

  nextEnd() {
    this.end++;
    this.audio.click();
    this.startEnd();
  }

  burst(x, y, n, colour) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2, v = this.rng.range(18, 95);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14,
        r: this.rng.range(1.4, 3.4), life: this.rng.range(0.45, 0.95), colour,
      });
    }
  }

  celebrate() {
    const colours = ['rgba(198,47,59,A)', 'rgba(229,168,18,A)', 'rgba(43,94,167,A)', 'rgba(246,236,216,A)'];
    for (let i = 0; i < 130; i++) {
      this.particles.push({
        x: HOUSE_X + this.rng.range(-190, 190), y: CENTRE_Y + this.rng.range(-190, 60),
        vx: this.rng.range(-46, 46), vy: this.rng.range(-30, 90),
        r: this.rng.range(2, 4.6), life: this.rng.range(1.2, 2.6),
        colour: this.rng.pick(colours),
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 55 * dt; p.life -= dt * 0.75;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  summary() {
    return {
      phase: this.phase, end: this.end, hammer: this.hammer,
      score: { ...this.score }, thrown: { ...this.thrown },
      stonesLive: this.stones.filter((s) => s.live).length,
      power: Math.round(this.power), spin: this.spin,
    };
  }
}
