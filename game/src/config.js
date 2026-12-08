// NEON TIDE PINBALL — table geometry and tuning constants.
// The table lives in a logical 520 x 760 space; render.js scales it onto the
// left of a 1280 x 720 canvas, with the scoreboard panel on the right.
// All lengths are in table units, all angles in radians (y grows downwards).
export const TABLE_W = 520;
export const TABLE_H = 760;
export const BALL_R = 10;
export const GRAVITY = 1500;
export const MAX_BALLS = 3;
export const BALL_SAVE_SECONDS = 12;

// Flippers: pivots, length, rest/active angles (left points right, right left).
export const FLIPPER_LEN = 85;
export const FLIPPER_R = 9;
export const FLIPPER_UP_SPEED = 26; // rad/s snapping up
export const FLIPPER_DOWN_SPEED = 16; // rad/s falling back
export const LEFT_FLIPPER = { px: 160, py: 660, rest: 0.55, active: -0.55 };
export const RIGHT_FLIPPER = { px: 360, py: 660, rest: Math.PI - 0.55, active: Math.PI + 0.55 };

// Pop bumpers: centre, radius, kick speed, points.
export const BUMPERS = [
  { x: 170, y: 262, r: 26, kick: 560, points: 100, color: '#ff2e88' },
  { x: 260, y: 205, r: 26, kick: 560, points: 100, color: '#ffb400' },
  { x: 350, y: 262, r: 26, kick: 560, points: 100, color: '#ff2e88' },
];

// Slingshots: triangles above the flippers; the inner face (a-b) kicks the ball.
export const SLINGS = [
  { a: [135, 565], b: [198, 612], c: [135, 648], points: 50 },
  { a: [385, 565], b: [322, 612], c: [385, 648], points: 50 },
];

// Stand-up targets: small vertical plates on the left wall.
export const TARGETS = [
  { x: 58, y: 330, len: 30, points: 250 },
  { x: 58, y: 380, len: 30, points: 250 },
  { x: 58, y: 430, len: 30, points: 250 },
];

// Rollover lanes under the top arch: light T-I-D-E, all four lit = multiball.
export const LANES = [
  { x: 140, y: 128, letter: 'T' },
  { x: 213, y: 122, letter: 'I' },
  { x: 287, y: 122, letter: 'D' },
  { x: 360, y: 128, letter: 'E' },
];
export const LANE_POINTS = 500;
export const ALL_LANES_POINTS = 5000;

// Ramps: glowing tubes the ball can climb; the exit sensor pays the ramp bonus.
// Each ramp is a centreline polyline; table.js turns it into two wall polylines.
export const RAMPS = [
  {
    name: 'left',
    color: '#22e6ff',
    width: 36,
    points: [[100, 340], [72, 270], [78, 180], [120, 120], [180, 95], [225, 95]],
    exit: { x: 225, y: 95, r: 20 },
    pointsAward: 1000,
  },
  {
    name: 'right',
    color: '#ff2e88',
    width: 36,
    points: [[420, 340], [448, 270], [442, 180], [400, 120], [340, 95], [295, 95]],
    exit: { x: 295, y: 95, r: 20 },
    pointsAward: 1000,
  },
];

// Spinner in the middle of the table.
export const SPINNER = { x: 260, y: 430, len: 46, points: 100 };

// Plunger lane on the right edge.
export const LANE_X0 = 452; // inner wall of the plunger lane
export const LANE_X1 = 500; // outer wall
export const PLUNGER_REST = { x: 476, y: 700 };
export const PLUNGER_MIN_SPEED = 520;
export const PLUNGER_MAX_SPEED = 2050;

// The drain line: a ball whose centre passes it is lost.
export const DRAIN_Y = 745;

// Scoring.
export const SKILL_SHOT_POINTS = 2000;
export const TARGET_BANK_POINTS = 2500;
export const MULTIPLIER_STEP_BUMPERS = 8; // +1x per 8 bumper hits, max 5x
export const MAX_MULTIPLIER = 5;
