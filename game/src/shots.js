// NEON TIDE PINBALL — deterministic screenshot scenes.
// `?shot=start|play|ramp|end` stages the table (ball, score, lights, messages)
// and freezes the simulation so the frame is identical on every load.
// The game itself is fully playable without any shot parameter.
export function applyShot(game, name) {
  game.frozen = true;
  const s = game.scoring;

  if (name === 'start') {
    // Title screen over a lit table, ball parked in the plunger lane.
    game.state = 'title';
    const ball = { x: game.table.plungerRest.x, y: game.table.plungerRest.y, vx: 0, vy: 0, r: 10, inLane: true, saved: false, dead: false };
    game.balls = [ball];
    game.table.lanes[0].lit = true;
    game.table.lanes[2].lit = true;
    game.table.bumpers[1].flash = 1;
    return;
  }

  if (name === 'play') {
    // Mid-game: ball bouncing off the bumpers, TIDE half lit, score on the board.
    game.state = 'playing';
    s.score = 12450;
    s.multiplier = 2;
    s.bumperHits = 9;
    s.ballsLeft = 3;
    s.letters.T = true;
    s.letters.I = true;
    game.table.lanes[0].lit = true;
    game.table.lanes[1].lit = true;
    game.table.targets[0].lit = true;
    game.table.bumpers[0].flash = 1;
    game.table.bumpers[1].flash = 1;
    game.table.spinner.angle = 0.7;
    game.table.spinner.spin = 4;
    game.balls = [
      { x: 250, y: 300, vx: 180, vy: 260, r: 10, inLane: false, saved: false, dead: false },
    ];
    game.leftFlipper.angle = -0.2;
    game.rightFlipper.angle = Math.PI + 0.2;
    s.messages.push(
      { text: '+200', x: 260, y: 190, ttl: 1.1, color: '#ffb400' },
      { text: 'BUMPER', x: 260, y: 172, ttl: 1.1, color: '#ffb400' },
    );
    return;
  }

  if (name === 'ramp') {
    // The ball just flew the left ramp: combo x2, multiplier 3x, big score.
    game.state = 'playing';
    s.score = 28300;
    s.multiplier = 3;
    s.bumperHits = 17;
    s.ballsLeft = 2;
    s.rampCombo = 2;
    s.rampComboTimer = 8;
    s.letters.T = true;
    s.letters.I = true;
    s.letters.D = true;
    game.table.lanes[0].lit = true;
    game.table.lanes[1].lit = true;
    game.table.lanes[2].lit = true;
    game.table.targets[0].lit = true;
    game.table.targets[1].lit = true;
    game.table.bumpers[2].flash = 1;
    game.balls = [
      { x: 227, y: 112, vx: -160, vy: 120, r: 10, inLane: false, saved: false, dead: false, ramp: 'left' },
    ];
    s.messages.push(
      { text: 'RAMP! +6,000', x: 225, y: 73, ttl: 1.3, color: '#22e6ff' },
    );
    s.banner = { text: 'RAMP x2', sub: 'chain the ramps for more', ttl: 1.2, color: '#22e6ff' };
    return;
  }

  if (name === 'end') {
    // Game over: final score, NEW BEST, multiball lights still glowing.
    game.state = 'gameover';
    s.score = 47850;
    s.multiplier = 5;
    s.bumperHits = 41;
    s.ballsLeft = 0;
    s.letters.T = true;
    s.letters.I = true;
    s.letters.D = true;
    s.letters.E = true;
    game.table.lanes.forEach((l) => { l.lit = true; });
    game.table.targets.forEach((t) => { t.lit = true; });
    game.newBest = true;
    game.best = 47850;
    s.best = 47850;
    game.balls = [];
    return;
  }

  // Unknown shot name: unfreeze and play normally.
  game.frozen = false;
}
