// NEON TIDE PINBALL — builds the table's static colliders from config.js.
// Walls are plain segments. Ramp tubes are built from a centreline polyline by
// offsetting it to both sides. The plunger lane's top has a one-way gate: a ball
// launched up the lane passes it, a ball falling back from the arch is deflected
// into the field instead of dropping back down the lane.
import {
  TABLE_W, BUMPERS, SLINGS, TARGETS, LANES, RAMPS, SPINNER,
  LANE_X0, LANE_X1, PLUNGER_REST,
} from './config.js';

function seg(ax, ay, bx, by, extra = {}) {
  return { ax, ay, bx, by, ...extra };
}

// Offset a polyline to both sides by half the width; returns two wall polylines.
function channelWalls(points, width) {
  const half = width / 2;
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[Math.max(0, i - 1)];
    const [nx, ny] = points[Math.min(points.length - 1, i + 1)];
    let dx = nx - px;
    let dy = ny - py;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    // Normal (perpendicular), pointing to the left of travel.
    const ox = -dy * half;
    const oy = dx * half;
    left.push([x + ox, y + oy]);
    right.push([x - ox, y - oy]);
  }
  const walls = [];
  for (let i = 0; i < left.length - 1; i++) {
    walls.push(seg(left[i][0], left[i][1], left[i + 1][0], left[i + 1][1], { ramp: true }));
    walls.push(seg(right[i][0], right[i][1], right[i + 1][0], right[i + 1][1], { ramp: true }));
  }
  return walls;
}

export function buildTable() {
  const walls = [];

  // Top arch: a half-ellipse over the table (rx 240, ry 145), as short segments.
  // It spans from the left wall top (20, 150) over (260, 5) to (500, 150), and
  // clears the lane guide hook (which peaks at y 40) everywhere.
  const cx = 260;
  const cy = 150;
  const rx = 240;
  const ry = 145;
  const steps = 16;
  let prev = [cx - rx, cy];
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    const p = [cx + rx * Math.cos(a), cy - ry * Math.sin(a)];
    walls.push(seg(prev[0], prev[1], p[0], p[1]));
    prev = p;
  }

  // Outer walls.
  walls.push(seg(20, 150, 20, 620)); // left wall
  walls.push(seg(20, 620, 120, 700)); // left lower angle (outlane outer)
  walls.push(seg(LANE_X1, 150, LANE_X1, 700)); // right outer wall
  walls.push(seg(LANE_X1, 700, 430, 722)); // right lower angle into the lane floor
  walls.push(seg(LANE_X0, 730, LANE_X1, 730)); // plunger lane floor
  walls.push(seg(LANE_X0, 150, LANE_X0, 620)); // plunger lane inner wall
  walls.push(seg(LANE_X0, 620, 400, 700)); // right lower angle (outlane outer)

  // Outlane dividers: a ball slipping in here bypasses the flipper and drains.
  // They stand 30 units from the slingshot vertices: any closer and a ball can
  // wedge in the V between divider and sling and sit there forever.
  walls.push(seg(105, 520, 105, 645)); // left outlane divider
  walls.push(seg(415, 520, 415, 645)); // right outlane divider

  // Outlane deflectors: a ball hugging a side wall on its way down (for
  // example after a full-power launch around the top) is kicked back toward
  // the slingshots instead of dropping straight into the outlane mouth.
  walls.push(seg(20, 470, 75, 530));
  walls.push(seg(LANE_X0, 470, 415, 530));

  // Lane guide: a quarter-circle hook over the plunger lane, centred (376, 150)
  // at radius 110 — the ball's centre travels a radius-100 circle around the
  // same centre, so the ball (r 10) rides the hook's concave side from
  // (486, 150) up to (376, 40) and leaves moving left into the field. The hook
  // also seals the lane: no ball from the field can fall back down it.
  // (The first hook used radius 100, the ball's own path: the ball rode its
  // convex side, was pushed right, and bounced off the arch back down the lane.)
  const gc = [376, 150];
  const gr = 110;
  const gsteps = 12;
  let gprev = [gc[0] + gr, gc[1]];
  for (let i = 1; i <= gsteps; i++) {
    const a = (i / gsteps) * (Math.PI / 2);
    const p = [gc[0] + gr * Math.cos(a), gc[1] - gr * Math.sin(a)];
    walls.push(seg(gprev[0], gprev[1], p[0], p[1]));
    gprev = p;
  }

  // Ramp tubes.
  const ramps = RAMPS.map((def) => ({
    def,
    walls: channelWalls(def.points, def.width),
  }));
  for (const ramp of ramps) walls.push(...ramp.walls);

  // Slingshot faces: the inner edge (a-b) is the live face; the other two edges
  // are plain walls so the ball cannot pass through the triangle.
  const slings = SLINGS.map((s) => ({
    face: seg(s.a[0], s.a[1], s.b[0], s.b[1], { sling: true }),
    back1: seg(s.b[0], s.b[1], s.c[0], s.c[1]),
    back2: seg(s.c[0], s.c[1], s.a[0], s.a[1]),
    points: s.points,
  }));
  for (const s of slings) walls.push(s.back1, s.back2);

  // Stand-up targets are short vertical plates on the left wall.
  const targets = TARGETS.map((t) => ({
    ...t,
    seg: seg(t.x, t.y - t.len / 2, t.x, t.y + t.len / 2, { target: true }),
    lit: false,
    flash: 0,
  }));

  return {
    walls,
    bumpers: BUMPERS.map((b) => ({ ...b, flash: 0 })),
    slings,
    targets,
    lanes: LANES.map((l) => ({ ...l, lit: false, flash: 0 })),
    ramps,
    spinner: { ...SPINNER, angle: 0, spin: 0, flash: 0 },
    plungerRest: { ...PLUNGER_REST },
  };
}
