// NEON TIDE PINBALL — the ball: position, velocity, and the few states a ball
// carries (in the plunger lane, saved by the ball saver, or live in play).
import { BALL_R } from './config.js';

export function makeBall(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    r: BALL_R,
    inLane: false, // sitting in the plunger lane waiting for launch
    saved: false, // ball saver already used for this ball
    dead: false,
  };
}
