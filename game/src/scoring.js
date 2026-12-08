// NEON TIDE PINBALL — score, multiplier, TIDE letters, target bank, ramp
// combos, multiball and the floating messages the table shows.
// Every award goes through add(), which applies the multiplier and records a
// message the renderer shows where the points were won.
import {
  LANE_POINTS, ALL_LANES_POINTS, TARGET_BANK_POINTS, SKILL_SHOT_POINTS,
  MULTIPLIER_STEP_BUMPERS, MAX_MULTIPLIER,
} from './config.js';

export class Scoring {
  constructor() {
    this.score = 0;
    this.best = 0;
    this.multiplier = 1;
    this.bumperHits = 0;
    this.ballsLeft = 3;
    this.letters = { T: false, I: false, D: false, E: false };
    this.targetsLit = 0;
    this.rampCombo = 0;
    this.rampComboTimer = 0;
    this.multiballArmed = false;
    this.messages = []; // { text, x, y, ttl, color }
    this.banner = null; // { text, sub, ttl, color } big centre message
    this.skillShotWindow = 0; // seconds after launch in which a lane = skill shot
    this.skillShotDone = false;
    this.events = []; // one-frame event flags the main loop reads: 'multiball', 'drain'
  }

  resetGame() {
    this.score = 0;
    this.multiplier = 1;
    this.bumperHits = 0;
    this.ballsLeft = 3;
    this.resetLetters();
    this.targetsLit = 0;
    this.rampCombo = 0;
    this.rampComboTimer = 0;
    this.multiballArmed = false;
    this.messages = [];
    this.banner = null;
    this.events = [];
  }

  resetLetters() {
    this.letters = { T: false, I: false, D: false, E: false };
  }

  add(base, label, x, y, color = '#9ff5ff') {
    const pts = base * this.multiplier;
    this.score += pts;
    if (x !== undefined) {
      this.messages.push({ text: `+${pts.toLocaleString('en-US')}`, x, y, ttl: 1.1, color });
      if (label) this.messages.push({ text: label, x, y: y - 18, ttl: 1.1, color });
    }
    return pts;
  }

  showBanner(text, sub, color = '#22e6ff', ttl = 1.6) {
    this.banner = { text, sub: sub || '', ttl, color };
  }

  onBumper(b, x, y) {
    this.bumperHits += 1;
    const step = Math.floor(this.bumperHits / MULTIPLIER_STEP_BUMPERS) + 1;
    if (step > this.multiplier && step <= MAX_MULTIPLIER) {
      this.multiplier = step;
      this.showBanner(`${step}x MULTIPLIER`, 'bumpers are paying off', '#ffb400', 1.4);
    }
    this.add(b.points, null, x, y, b.color);
  }

  onSling(points, x, y) {
    this.add(points, null, x, y, '#c9f7ff');
  }

  onSpinner(points, x, y) {
    this.add(points, null, x, y, '#ffe08a');
  }

  onTarget(index, x, y) {
    this.targetsLit += 1;
    this.add(250, null, x, y, '#ffb400');
    if (this.targetsLit >= 3) {
      this.targetsLit = 0;
      this.score += TARGET_BANK_POINTS;
      this.showBanner('TARGET BANK!', `+${TARGET_BANK_POINTS.toLocaleString('en-US')}`, '#ffb400');
      return true; // bank completed: table resets the target lights
    }
    return false;
  }

  onLane(letter, x, y) {
    if (this.letters[letter]) return false;
    this.letters[letter] = true;
    this.add(LANE_POINTS, letter, x, y, '#22e6ff');
    if (this.skillShotWindow > 0 && !this.skillShotDone) {
      this.skillShotDone = true;
      this.score += SKILL_SHOT_POINTS;
      this.showBanner('SKILL SHOT!', `+${SKILL_SHOT_POINTS.toLocaleString('en-US')}`, '#7dffce');
    }
    const lit = Object.values(this.letters).filter(Boolean).length;
    if (lit === 4) {
      this.resetLetters();
      this.score += ALL_LANES_POINTS;
      this.multiballArmed = true;
      this.events.push('multiball');
      this.showBanner('TIDE COMPLETE!', 'MULTIBALL — 3 balls!', '#ff2e88', 2.0);
    }
    return true;
  }

  onRamp(rampDef, x, y) {
    this.rampCombo = this.rampComboTimer > 0 ? this.rampCombo + 1 : 1;
    this.rampComboTimer = 10;
    const pts = rampDef.pointsAward * this.rampCombo;
    this.score += pts * this.multiplier;
    // The message floats above the ramp exit, clear of the TIDE lane lights
    // just below it.
    this.messages.push({
      text: `RAMP! +${(pts * this.multiplier).toLocaleString('en-US')}`,
      x, y: y - 52, ttl: 1.3, color: rampDef.color,
    });
    if (this.rampCombo >= 2) {
      this.showBanner(`RAMP x${this.rampCombo}`, 'chain the ramps for more', rampDef.color, 1.2);
    }
  }

  update(dt) {
    if (this.rampComboTimer > 0) {
      this.rampComboTimer -= dt;
      if (this.rampComboTimer <= 0) this.rampCombo = 0;
    }
    if (this.skillShotWindow > 0) this.skillShotWindow -= dt;
    for (const m of this.messages) m.ttl -= dt;
    this.messages = this.messages.filter((m) => m.ttl > 0);
    if (this.banner) {
      this.banner.ttl -= dt;
      if (this.banner.ttl <= 0) this.banner = null;
    }
  }

  takeEvent(name) {
    const i = this.events.indexOf(name);
    if (i >= 0) {
      this.events.splice(i, 1);
      return true;
    }
    return false;
  }
}
