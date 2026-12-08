// NEON TIDE PINBALL — the game itself: state machine, fixed-timestep physics,
// scoring hooks, plunger, ball saver, multiball and the drain.
// The Game class is DOM-free so it can be stepped headless in Node for testing;
// the browser bootstrap at the bottom wires it to a canvas, input and sound.
import {
  TABLE_W, TABLE_H, GRAVITY, MAX_BALLS, BALL_SAVE_SECONDS,
  LEFT_FLIPPER, RIGHT_FLIPPER, BUMPERS, SPINNER,
  PLUNGER_MIN_SPEED, PLUNGER_MAX_SPEED, DRAIN_Y, LANE_X0, LANE_X1,
} from './config.js';
import { buildTable } from './table.js';
import { Flipper } from './flippers.js';
import { makeBall } from './ball.js';
import { Scoring } from './scoring.js';
import { makeRng } from './random.js';
import { collideCircleSegment, collideCircleCircle } from './physics.js';
import { sfx, unlockAudio, setMuted, isMuted } from './audio.js';

export const STEP = 1 / 240;

export class Game {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.table = buildTable();
    this.leftFlipper = new Flipper(LEFT_FLIPPER, 'left');
    this.rightFlipper = new Flipper(RIGHT_FLIPPER, 'right');
    this.scoring = new Scoring();
    this.balls = [];
    this.particles = [];
    this.state = 'title'; // 'title' | 'playing' | 'gameover'
    this.paused = false;
    this.frozen = false; // screenshot scenes: render one staged frame, no physics
    this.plungerPower = 0;
    this.plungerCharging = false;
    this.ballSaveTimer = 0;
    this.ballSaveActive = false;
    this.time = 0;
    this.newBest = false;
    this.best = 0;
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('neon-tide-best') : null;
      this.best = saved ? parseInt(saved, 10) || 0 : 0;
    } catch (e) {
      this.best = 0;
    }
    this.scoring.best = this.best;
    this.shotName = null;
  }

  startGame() {
    this.scoring.resetGame();
    this.scoring.best = this.best;
    this.balls = [];
    this.particles = [];
    this.newBest = false;
    this.state = 'playing';
    this.serveBall();
  }

  serveBall() {
    const ball = makeBall(this.table.plungerRest.x, this.table.plungerRest.y);
    ball.inLane = true;
    this.balls = [ball];
    this.plungerPower = 0;
    this.plungerCharging = false;
    this.ballSaveTimer = BALL_SAVE_SECONDS;
    this.ballSaveActive = true;
    this.scoring.skillShotWindow = 0;
    this.scoring.skillShotDone = false;
  }

  launchBall(power) {
    const ball = this.balls.find((b) => b.inLane);
    if (!ball) return;
    ball.inLane = false;
    const speed = PLUNGER_MIN_SPEED + (PLUNGER_MAX_SPEED - PLUNGER_MIN_SPEED) * power;
    ball.vy = -speed;
    ball.vx = 0;
    this.scoring.skillShotWindow = 3;
    this.scoring.skillShotDone = false;
    sfx.launch();
    this.burst(ball.x, ball.y - 20, '#22e6ff', 10);
  }

  spawnMultiball() {
    for (const [x, vx] of [[250, -120], [272, 140]]) {
      const ball = makeBall(x, 110);
      ball.vx = vx;
      ball.vy = 60;
      this.balls.push(ball);
    }
    sfx.multiball();
    this.burst(260, 130, '#ff2e88', 24);
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 60 + this.rng() * 220;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.5 + this.rng() * 0.5,
        maxLife: 1,
        size: 2 + this.rng() * 3,
        color,
      });
    }
  }

  // One fixed physics step for every live ball.
  stepPhysics(dt) {
    for (const ball of this.balls) {
      if (ball.dead || ball.inLane) continue;
      ball.vy += GRAVITY * dt;
      // Mild air drag keeps speeds sane.
      ball.vx *= 0.9995;
      ball.vy *= 0.9995;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      this.collideBall(ball, dt);
    }
    // Ball-to-ball collisions (multiball).
    const live = this.balls.filter((b) => !b.dead && !b.inLane);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        collideCircleCircle(live[i], live[j].x, live[j].y, live[j].r, 0.9);
      }
    }
    // Nudge rescue: a ball that sits nearly still for 1.5 s (balanced on a
    // sharp point, where the push-out each step cancels gravity and the ball
    // jitters in place forever) gets a nudge toward the middle, like a player
    // bumping the table. In normal play a ball is never this still.
    for (const ball of live) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed < 25) {
        ball.stillTime = (ball.stillTime || 0) + dt;
        if (ball.stillTime > 1.5) {
          ball.stillTime = 0;
          ball.vx += ball.x < 260 ? 90 : -90;
          ball.vy -= 50;
          this.scoring.messages.push({ text: 'NUDGE!', x: ball.x, y: ball.y - 20, ttl: 0.9, color: '#7dffce' });
        }
      } else {
        ball.stillTime = 0;
      }
    }
  }

  collideBall(ball, dt) {
    const table = this.table;
    // Walls (two passes: the second catches corners the first push created).
    for (let pass = 0; pass < 2; pass++) {
      for (const w of table.walls) {
        if (w.oneWay) {
          // Gate: only solid to a ball on the arch side moving back toward the lane.
          const side = (ball.x - w.ax) * w.ny - (ball.y - w.ay) * w.nx;
          const along = ball.vx * w.nx + ball.vy * w.ny;
          if (side > 0 && along < 0) collideCircleSegment(ball, w, 0.3);
          continue;
        }
        collideCircleSegment(ball, w, w.ramp ? 0.2 : 0.4);
      }
    }

    // Pop bumpers.
    for (const b of table.bumpers) {
      const d = Math.hypot(ball.x - b.x, ball.y - b.y);
      if (d < ball.r + b.r && d > 0) {
        const nx = (ball.x - b.x) / d;
        const ny = (ball.y - b.y) / d;
        ball.x = b.x + nx * (ball.r + b.r);
        ball.y = b.y + ny * (ball.r + b.r);
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= 2 * vn * nx;
          ball.vy -= 2 * vn * ny;
        }
        ball.vx += nx * b.kick * 0.55;
        ball.vy += ny * b.kick * 0.55;
        b.flash = 0.18;
        this.scoring.onBumper(b, b.x, b.y - b.r - 8);
        sfx.bumper();
        this.burst(b.x, b.y, b.color, 8);
      }
    }

    // Slingshot faces: kick along the face normal.
    for (const s of table.slings) {
      const f = s.face;
      const dx = f.bx - f.ax;
      const dy = f.by - f.ay;
      const len = Math.hypot(dx, dy) || 1;
      // Normal pointing into the field (up-right for the left sling).
      let nx = -dy / len;
      let ny = dx / len;
      if (s === table.slings[0] && nx < 0) { nx = -nx; ny = -ny; }
      if (s === table.slings[1] && nx > 0) { nx = -nx; ny = -ny; }
      const impact = collideCircleSegment(ball, f, 0.6);
      if (impact > 60) {
        ball.vx += nx * 340;
        ball.vy += ny * 340;
        s.flash = 0.18;
        this.scoring.onSling(s.points, (f.ax + f.bx) / 2, (f.ay + f.by) / 2 - 14);
        sfx.sling();
      }
    }

    // Flippers.
    for (const f of [this.leftFlipper, this.rightFlipper]) {
      const impact = f.collide(ball);
      if (impact > 120) sfx.flipper();
    }

    // Spinner.
    const sp = table.spinner;
    const sa = sp.angle;
    const shx = Math.cos(sa) * (sp.len / 2);
    const shy = Math.sin(sa) * (sp.len / 2);
    const spinSeg = { ax: sp.x - shx, ay: sp.y - shy, bx: sp.x + shx, by: sp.y + shy };
    const spinHit = collideCircleSegment(ball, spinSeg, 0.6);
    if (spinHit > 60) {
      sp.spin += (ball.vx * -Math.sin(sa) + ball.vy * Math.cos(sa)) * 0.02 + 6;
      sp.flash = 0.15;
      this.scoring.onSpinner(sp.points, sp.x, sp.y - 40);
      sfx.spinner();
    }

    // Stand-up targets.
    for (let i = 0; i < table.targets.length; i++) {
      const t = table.targets[i];
      if (t.lit) continue;
      const hit = collideCircleSegment(ball, t.seg, 0.5);
      if (hit > 40) {
        t.lit = true;
        t.flash = 0.3;
        const done = this.scoring.onTarget(i, t.x + 26, t.y);
        sfx.target();
        if (done) {
          for (const tt of table.targets) tt.lit = false;
          this.burst(58, 380, '#ffb400', 16);
        }
      }
    }

    // Rollover lanes (sensors).
    for (const lane of table.lanes) {
      if (lane.lit) continue;
      const d = Math.hypot(ball.x - lane.x, ball.y - lane.y);
      if (d < ball.r + 14) {
        lane.lit = true;
        lane.flash = 0.3;
        this.scoring.onLane(lane.letter, lane.x, lane.y - 22);
        sfx.lane();
      }
    }

    // Ramp exits (sensors): only pay when this ball actually climbed the ramp.
    // A ball merely flying across the top must not collect the bonus: the ball
    // is marked when it enters the ramp mouth moving up, and the mark clears
    // once it drops back below the tubes.
    for (const ramp of table.ramps) {
      const mouth = ramp.def.points[0];
      if (Math.hypot(ball.x - mouth[0], ball.y - mouth[1]) < ball.r + 26 && ball.vy < 0) {
        ball.ramp = ramp.def.name;
      }
      if (ball.y > 380) ball.ramp = null;
      const e = ramp.def.exit;
      const d = Math.hypot(ball.x - e.x, ball.y - e.y);
      if (d < ball.r + e.r && !ramp.cooldown && ball.ramp === ramp.def.name) {
        ramp.cooldown = 1.2;
        ball.ramp = null;
        this.scoring.onRamp(ramp.def, e.x, e.y + 30);
        sfx.ramp();
        this.burst(e.x, e.y, ramp.def.color, 14);
      }
    }

    // Drain.
    if (ball.y > DRAIN_Y) {
      ball.dead = true;
      this.onDrain(ball);
    }
  }

  onDrain(ball) {
    sfx.drain();
    this.burst(ball.x, Math.min(ball.y, DRAIN_Y), '#ff2e88', 12);
    if (this.ballSaveTimer > 0 && !ball.saved) {
      // Ball saver: this ball comes back free.
      ball.saved = true;
      ball.dead = false;
      ball.x = this.table.plungerRest.x;
      ball.y = this.table.plungerRest.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.inLane = true;
      this.scoring.showBanner('BALL SAVE!', 'that one was free', '#7dffce', 1.4);
      return;
    }
    const live = this.balls.filter((b) => !b.dead);
    if (live.length === 0) {
      this.scoring.ballsLeft -= 1;
      if (this.scoring.ballsLeft > 0) {
        this.serveBall();
      } else {
        this.endGame();
      }
    }
  }

  endGame() {
    this.state = 'gameover';
    if (this.scoring.score > this.best) {
      this.best = this.scoring.score;
      this.newBest = true;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('neon-tide-best', String(this.best));
        }
      } catch (e) {
        // Best score is decoration; never let storage break the game.
      }
    }
    this.scoring.best = this.best;
    sfx.gameOver();
  }

  update(dt, input) {
    this.time += dt;

    // Frozen screenshot scene: nothing decays, nothing moves — the staged
    // frame (messages, banner, flashes) must still be there when the
    // screenshot is taken seconds after load.
    if (this.frozen) return;

    // Decay flashes and cooldowns.
    for (const b of this.table.bumpers) if (b.flash > 0) b.flash -= dt;
    for (const s of this.table.slings) if (s.flash > 0) s.flash -= dt;
    for (const t of this.table.targets) if (t.flash > 0) t.flash -= dt;
    for (const l of this.table.lanes) if (l.flash > 0) l.flash -= dt;
    const sp = this.table.spinner;
    if (sp.flash > 0) sp.flash -= dt;
    sp.angle += sp.spin * dt;
    sp.spin *= Math.pow(0.4, dt);
    if (Math.abs(sp.spin) < 0.01) sp.spin = 0;
    for (const r of this.table.ramps) if (r.cooldown > 0) r.cooldown -= dt;
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.scoring.update(dt);
    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer -= dt;
      if (this.ballSaveTimer <= 0) this.ballSaveActive = false;
    }

    // Pause / mute / restart keys.
    if (input) {
      if (input.pausePressed && this.state === 'playing') this.paused = !this.paused;
      if (input.mutePressed) setMuted(!isMuted());
      if (input.restartPressed && this.state === 'gameover') this.startGame();
    }
    if (this.paused) return;

    if (this.state === 'title') {
      // Attract mode: the flippers twitch, bumpers glow on a timer.
      if (input && (input.plungerReleased || input.anyPressed)) {
        unlockAudio();
        this.startGame();
      }
      return;
    }

    if (this.state === 'gameover') {
      if (input && (input.plungerReleased || input.restartPressed)) {
        unlockAudio();
        this.startGame();
      }
      return;
    }

    // Playing.
    if (input) {
      this.leftFlipper.pressed = input.left;
      this.rightFlipper.pressed = input.right;
      const laneBall = this.balls.find((b) => b.inLane);
      if (laneBall) {
        if (input.plungerHeld) {
          this.plungerCharging = true;
          this.plungerPower = Math.min(1, this.plungerPower + dt / 1.1);
        } else if (this.plungerCharging) {
          this.plungerCharging = false;
        }
        if (input.plungerReleased && this.plungerPower > 0.02) {
          this.launchBall(this.plungerPower);
          this.plungerPower = 0;
        }
      }
    }

    this.leftFlipper.update(dt);
    this.rightFlipper.update(dt);

    // Fixed substeps for stable collisions.
    let remaining = dt;
    while (remaining > 0) {
      const h = Math.min(STEP, remaining);
      this.stepPhysics(h);
      remaining -= h;
    }

    // Multiball trigger.
    if (this.scoring.takeEvent('multiball')) this.spawnMultiball();
  }
}

// ---- browser bootstrap (skipped when imported headless in Node) ----
if (typeof document !== 'undefined') {
  const { draw, VIEW_W, VIEW_H } = await import('./render.js');
  const { Input } = await import('./input.js');
  const { applyShot } = await import('./shots.js');

  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const game = new Game(seed);
  game.shotName = params.get('shot');

  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const input = new Input(canvas);

  if (game.shotName) applyShot(game, game.shotName);

  window.__game = game;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 0.016);
    last = now;
    game.update(dt, input);
    draw(ctx, game);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
