// NEON TIDE PINBALL — everything the player sees, drawn on one canvas.
// Layout: the table (520 x 760 logical) sits on the left, scaled to fit; the
// right panel holds the scoreboard, TIDE lights, multiplier and the rules.
// The whole look is deep-sea neon: dark water, glowing cyan and magenta.
import { TABLE_W, TABLE_H, BALL_R, LANE_X0, LANE_X1, PLUNGER_REST } from './config.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCALE = 0.895;
export const OX = 55;
export const OY = 20;

function tx(x) { return OX + x * SCALE; }
function ty(y) { return OY + y * SCALE; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowLine(ctx, points, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(tx(points[0][0]), ty(points[0][1]));
  for (let i = 1; i < points.length; i++) ctx.lineTo(tx(points[i][0]), ty(points[i][1]));
  ctx.stroke();
  ctx.restore();
}

function drawPanel(ctx, game) {
  const s = game.scoring;
  const x0 = 580;
  const x1 = 1250;
  ctx.save();
  roundRect(ctx, x0, 20, x1 - x0, 680, 18);
  ctx.fillStyle = 'rgba(8, 26, 44, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 230, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Title.
  ctx.fillStyle = '#22e6ff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 18;
  ctx.fillText('NEON TIDE', x0 + 28, 82);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dd7e8';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('D E E P - S E A   P I N B A L L', x0 + 30, 110);

  // Score.
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('SCORE', x0 + 28, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 16;
  ctx.fillText(s.score.toLocaleString('en-US'), x0 + 28, 232);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`BEST  ${Math.max(s.best, s.score).toLocaleString('en-US')}`, x0 + 28, 268);

  // Multiplier + ramp combo.
  ctx.fillStyle = s.multiplier > 1 ? '#ffb400' : '#8fa8c0';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${s.multiplier}x  MULTIPLIER`, x0 + 28, 316);
  if (s.rampCombo >= 2) {
    ctx.fillStyle = '#ff2e88';
    ctx.fillText(`RAMP COMBO x${s.rampCombo}`, x0 + 320, 316);
  }

  // TIDE letters.
  ctx.font = '900 44px system-ui, sans-serif';
  let lx = x0 + 28;
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('SPELL  TIDE  FOR MULTIBALL', x0 + 28, 362);
  for (const letter of ['T', 'I', 'D', 'E']) {
    const lit = s.letters[letter];
    ctx.save();
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (lit) {
      ctx.fillStyle = '#22e6ff';
      ctx.shadowColor = '#22e6ff';
      ctx.shadowBlur = 20;
    } else {
      ctx.fillStyle = 'rgba(140, 170, 195, 0.35)';
    }
    ctx.fillText(letter, lx + 26, 412);
    ctx.restore();
    lx += 62;
  }
  ctx.textAlign = 'left';

  // Balls left.
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('BALLS', x0 + 28, 462);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x0 + 44 + i * 34, 490, 11, 0, Math.PI * 2);
    if (i < s.ballsLeft) {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
    } else {
      ctx.fillStyle = 'rgba(140, 170, 195, 0.25)';
    }
    ctx.fill();
    ctx.restore();
  }
  if (game.ballSaveActive) {
    ctx.fillStyle = '#7dffce';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText('BALL SAVE ON', x0 + 180, 498);
  }

  // Last big message line.
  if (s.banner) {
    ctx.fillStyle = s.banner.color;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(s.banner.text, x0 + 28, 552);
    if (s.banner.sub) {
      ctx.fillStyle = '#c9e6f2';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText(s.banner.sub, x0 + 28, 580);
    }
  }

  // Rules / controls.
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '600 17px system-ui, sans-serif';
  const rules = [
    'Z / ←  left flipper      / / →  right flipper',
    'SPACE hold to charge, release to launch',
    'Ramps pay 1,000 — chain them for combos',
    'Bumpers build the multiplier up to 5x',
    'P pause    M mute    R restart',
  ];
  let ry = 622;
  for (const line of rules) {
    ctx.fillText(line, x0 + 28, ry);
    ry += 24;
  }
  ctx.restore();
}

function drawTableBase(ctx) {
  // Water-dark table with a soft vignette.
  const g = ctx.createLinearGradient(0, ty(0), 0, ty(TABLE_H));
  g.addColorStop(0, '#0a2436');
  g.addColorStop(0.55, '#071a2c');
  g.addColorStop(1, '#051221');
  roundRect(ctx, tx(0), ty(0), TABLE_W * SCALE, TABLE_H * SCALE, 26);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 230, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Faint bubble dots for depth.
  ctx.save();
  ctx.fillStyle = 'rgba(120, 220, 255, 0.10)';
  const dots = [[90, 90, 3], [420, 130, 2], [250, 520, 3], [150, 560, 2], [380, 600, 3], [300, 640, 2], [60, 240, 2], [460, 420, 2]];
  for (const [x, y, r] of dots) {
    ctx.beginPath();
    ctx.arc(tx(x), ty(y), r * SCALE, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRamps(ctx, game) {
  for (const ramp of game.table.ramps) {
    const pts = ramp.def.points;
    // Translucent tube.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = ramp.def.color;
    ctx.lineWidth = ramp.def.width * SCALE;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(pts[0][0]), ty(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(tx(pts[i][0]), ty(pts[i][1]));
    ctx.stroke();
    ctx.restore();
    // Glowing edges.
    glowLine(ctx, pts, ramp.def.color, 2.5, 0.9);
    // RAMP label at the entrance.
    ctx.save();
    ctx.fillStyle = ramp.def.color;
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const e = pts[0];
    ctx.fillText('RAMP', tx(e[0]), ty(e[1] + 52));
    ctx.restore();
  }
}

function drawBumpers(ctx, game) {
  for (const b of game.table.bumpers) {
    const x = tx(b.x);
    const y = ty(b.y);
    const r = b.r * SCALE;
    ctx.save();
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, b.color);
    g.addColorStop(1, '#3d0a24');
    ctx.fillStyle = g;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.flash > 0 ? 30 : 14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSlings(ctx, game) {
  for (const s of game.table.slings) {
    const f = s.face;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tx(f.ax), ty(f.ay));
    ctx.lineTo(tx(f.bx), ty(f.by));
    ctx.lineTo(tx(s.back1.bx), ty(s.back1.by));
    ctx.closePath();
    ctx.fillStyle = s.flash > 0 ? 'rgba(255, 212, 90, 0.9)' : 'rgba(255, 180, 0, 0.45)';
    ctx.shadowColor = '#ffb400';
    ctx.shadowBlur = s.flash > 0 ? 22 : 8;
    ctx.fill();
    ctx.restore();
  }
}

function drawTargets(ctx, game) {
  for (const t of game.table.targets) {
    ctx.save();
    const x = tx(t.x);
    const y0 = ty(t.y - t.len / 2);
    const y1 = ty(t.y + t.len / 2);
    ctx.strokeStyle = t.lit ? '#ffb400' : '#c98a2e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#ffb400';
    ctx.shadowBlur = t.lit ? 18 : 4;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLanes(ctx, game) {
  for (const lane of game.table.lanes) {
    const x = tx(lane.x);
    const y = ty(lane.y);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 15 * SCALE, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? '#22e6ff' : 'rgba(140, 170, 195, 0.18)';
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = lane.lit ? 18 : 0;
    ctx.fill();
    ctx.fillStyle = lane.lit ? '#06222e' : '#9fc3d4';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, x, y + 0.5);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawSpinner(ctx, game) {
  const sp = game.table.spinner;
  const x = tx(sp.x);
  const y = ty(sp.y);
  const len = sp.len * SCALE;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sp.angle);
  ctx.fillStyle = '#ffe08a';
  ctx.shadowColor = '#ffb400';
  ctx.shadowBlur = sp.flash > 0 ? 20 : 8;
  roundRect(ctx, -3, -len / 2, 6, len, 3);
  ctx.fill();
  ctx.restore();
}

function drawWalls(ctx, game) {
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 230, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 8;
  for (const w of game.table.walls) {
    if (w.ramp) continue; // ramp walls are drawn with the tubes
    ctx.beginPath();
    ctx.moveTo(tx(w.ax), ty(w.ay));
    ctx.lineTo(tx(w.bx), ty(w.by));
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlippers(ctx, game) {
  for (const f of [game.leftFlipper, game.rightFlipper]) {
    const s = f.segment();
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (f.r * 2 - 2) * SCALE;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#ffe08a';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(tx(s.ax), ty(s.ay));
    ctx.lineTo(tx(s.bx), ty(s.by));
    ctx.stroke();
    ctx.restore();
    // Pivot bolt.
    ctx.save();
    ctx.fillStyle = '#ffb400';
    ctx.beginPath();
    ctx.arc(tx(f.px), ty(f.py), 6 * SCALE, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlunger(ctx, game) {
  const laneTop = ty(640);
  const laneBottom = ty(730);
  const x = tx((LANE_X0 + LANE_X1) / 2);
  // Power meter on the lane.
  const power = game.plungerPower;
  if (power > 0) {
    const h = (laneBottom - laneTop) * power;
    ctx.save();
    ctx.fillStyle = power > 0.8 ? '#ff2e88' : '#22e6ff';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 12;
    ctx.fillRect(x - 7, laneBottom - h, 14, h);
    ctx.restore();
  }
  // Spring.
  ctx.save();
  ctx.strokeStyle = '#9fc3d4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const baseY = ty(PLUNGER_REST.y + 14);
  for (let i = 0; i < 4; i++) {
    const y = baseY - i * 7 - game.plungerPower * 22;
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y + 3.5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBalls(ctx, game) {
  for (const b of game.balls) {
    if (b.dead) continue;
    const x = tx(b.x);
    const y = ty(b.y);
    ctx.save();
    const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, BALL_R * SCALE + 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#cfe9ff');
    g.addColorStop(1, '#5a8fc0');
    ctx.fillStyle = g;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, BALL_R * SCALE, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  ctx.save();
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(tx(p.x), ty(p.y), p.size * SCALE, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMessages(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const m of game.scoring.messages) {
    ctx.globalAlpha = Math.min(1, m.ttl);
    ctx.fillStyle = m.color;
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.shadowColor = m.color;
    ctx.shadowBlur = 10;
    ctx.fillText(m.text, tx(m.x), ty(m.y - (1.1 - m.ttl) * 26));
  }
  ctx.restore();
}

function drawBanner(ctx, game) {
  const b = game.scoring.banner;
  if (!b) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, b.ttl * 1.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = b.color;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 26;
  // Centred on the table (not the whole canvas): the scoreboard panel sits on
  // the right, and a canvas-centred banner lands on top of its text.
  ctx.fillText(b.text, tx(260), ty(330));
  if (b.sub) {
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = '#e8f6ff';
    ctx.shadowBlur = 8;
    ctx.fillText(b.sub, tx(260), ty(368));
  }
  ctx.restore();
}

function drawDrainLabel(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 46, 136, 0.85)';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼  DRAIN  ▼', tx(260), ty(752));
  ctx.restore();
}

function drawOverlay(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  if (game.state === 'title') {
    ctx.fillStyle = 'rgba(3, 10, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#22e6ff';
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = 34;
    ctx.fillText('NEON TIDE', VIEW_W / 2, 300);
    ctx.fillStyle = '#e8f6ff';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.shadowBlur = 10;
    ctx.fillText('D E E P - S E A   P I N B A L L', VIEW_W / 2, 352);
    ctx.fillStyle = '#9ff5ff';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('Z / ← and / / → flip  ·  hold SPACE to launch', VIEW_W / 2, 430);
    ctx.fillText('Spell TIDE for multiball  ·  Ramps pay 1,000', VIEW_W / 2, 468);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText('—  press SPACE to start  —', VIEW_W / 2, 540);
  } else if (game.state === 'gameover') {
    ctx.fillStyle = 'rgba(3, 10, 18, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ff2e88';
    ctx.font = '900 76px system-ui, sans-serif';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 30;
    ctx.fillText('GAME OVER', VIEW_W / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.shadowBlur = 14;
    ctx.fillText(game.scoring.score.toLocaleString('en-US'), VIEW_W / 2, 380);
    if (game.newBest) {
      ctx.fillStyle = '#ffb400';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST ★', VIEW_W / 2, 432);
    }
    ctx.fillStyle = '#9ff5ff';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('press R or SPACE to play again', VIEW_W / 2, 500);
  } else if (game.paused) {
    ctx.fillStyle = 'rgba(3, 10, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, 360);
  }
  ctx.restore();
}

export function draw(ctx, game) {
  // Page background.
  const bg = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  bg.addColorStop(0, '#04101d');
  bg.addColorStop(1, '#02060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawTableBase(ctx);
  drawRamps(ctx, game);
  drawWalls(ctx, game);
  drawTargets(ctx, game);
  drawLanes(ctx, game);
  drawSpinner(ctx, game);
  drawBumpers(ctx, game);
  drawSlings(ctx, game);
  drawPlunger(ctx, game);
  drawFlippers(ctx, game);
  drawBalls(ctx, game);
  drawParticles(ctx, game);
  drawMessages(ctx, game);
  drawDrainLabel(ctx);
  drawPanel(ctx, game);
  drawBanner(ctx, game);
  drawOverlay(ctx, game);
}
