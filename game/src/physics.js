// NEON TIDE PINBALL — circle physics against segments and circles.
// A ball is { x, y, vx, vy, r }. A segment is { ax, ay, bx, by }.
// Collisions are resolved by pushing the ball out along the contact normal and
// reflecting the velocity component along it (restitution e, 0 = dead, 1 = bouncy).
// Returns the impact speed along the normal (0 when there was no hit).

export function closestOnSegment(px, py, s) {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - s.ax) * dx + (py - s.ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: s.ax + dx * t, y: s.ay + dy * t, t };
}

export function collideCircleSegment(ball, s, restitution) {
  const c = closestOnSegment(ball.x, ball.y, s);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const d2 = nx * nx + ny * ny;
  const r = ball.r;
  if (d2 >= r * r || d2 === 0) return 0;
  const d = Math.sqrt(d2);
  nx /= d;
  ny /= d;
  // Push out of the wall.
  ball.x += nx * (r - d);
  ball.y += ny * (r - d);
  // Reflect the approaching velocity.
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const impact = -vn;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    return impact;
  }
  return 0;
}

export function collideCircleCircle(ball, cx, cy, cr, restitution) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const d2 = nx * nx + ny * ny;
  const r = ball.r + cr;
  if (d2 >= r * r || d2 === 0) return 0;
  const d = Math.sqrt(d2);
  nx /= d;
  ny /= d;
  ball.x = cx + nx * r;
  ball.y = cy + ny * r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const impact = -vn;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    return impact;
  }
  return 0;
}

// Distance from a point to a segment (for sensor checks).
export function distToSegment(px, py, s) {
  const c = closestOnSegment(px, py, s);
  return Math.hypot(px - c.x, py - c.y);
}
