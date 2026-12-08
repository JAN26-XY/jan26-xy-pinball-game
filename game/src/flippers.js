// NEON TIDE PINBALL — the two flippers.
// A flipper is a capsule (a segment with a radius) rotating around its pivot.
// When pressed it snaps up fast; released it falls back. The ball collision uses
// the contact point's own velocity, so a rising flipper really throws the ball.
import { FLIPPER_LEN, FLIPPER_R, FLIPPER_UP_SPEED, FLIPPER_DOWN_SPEED } from './config.js';
import { closestOnSegment } from './physics.js';

export class Flipper {
  constructor(def, side) {
    this.px = def.px;
    this.py = def.py;
    this.side = side; // 'left' | 'right'
    this.len = FLIPPER_LEN;
    this.r = FLIPPER_R;
    this.rest = def.rest;
    this.active = def.active;
    this.angle = def.rest;
    this.omega = 0; // rad/s, signed
    this.pressed = false;
  }

  tip() {
    return {
      x: this.px + Math.cos(this.angle) * this.len,
      y: this.py + Math.sin(this.angle) * this.len,
    };
  }

  segment() {
    const t = this.tip();
    return { ax: this.px, ay: this.py, bx: t.x, by: t.y };
  }

  update(dt) {
    const target = this.pressed ? this.active : this.rest;
    const speed = this.pressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED;
    const prev = this.angle;
    const dir = Math.sign(target - this.angle);
    let next = this.angle + dir * speed * dt;
    if (dir > 0) next = Math.min(next, target);
    else if (dir < 0) next = Math.max(next, target);
    else next = target;
    this.angle = next;
    this.omega = (next - prev) / Math.max(dt, 1e-6);
  }

  // Collide the ball with this flipper's capsule. The contact point moves with
  // the flipper's angular velocity, so a snap-up adds real bat speed to the ball.
  collide(ball) {
    const s = this.segment();
    const c = closestOnSegment(ball.x, ball.y, s);
    let nx = ball.x - c.x;
    let ny = ball.y - c.y;
    const rr = ball.r + this.r;
    const d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr || d2 === 0) return 0;
    const d = Math.sqrt(d2);
    nx /= d;
    ny /= d;
    ball.x += nx * (rr - d);
    ball.y += ny * (rr - d);
    // Velocity of the contact point on the flipper: omega x radius.
    const rx = c.x - this.px;
    const ry = c.y - this.py;
    const pvx = -this.omega * ry;
    const pvy = this.omega * rx;
    // Relative velocity along the normal; reflect with a lively restitution.
    const rvx = ball.vx - pvx;
    const rvy = ball.vy - pvy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const impact = -vn;
      const e = 0.35;
      ball.vx -= (1 + e) * vn * nx;
      ball.vy -= (1 + e) * vn * ny;
      return impact;
    }
    return 0;
  }
}
