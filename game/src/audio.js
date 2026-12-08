// NEON TIDE PINBALL — tiny WebAudio bleeps, synthesised live, no audio files.
// The context is created on the first user gesture; everything is guarded so the
// game also runs headless (where AudioContext may not exist) without errors.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (muted) return null;
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq, dur, type = 'square', vol = 0.05, slideTo = null) {
  const c = ensure();
  if (!c) return;
  try {
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (e) {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  flipper() { tone(220, 0.06, 'square', 0.04, 330); },
  bumper() { tone(880, 0.09, 'sine', 0.07, 440); },
  sling() { tone(330, 0.07, 'square', 0.05, 180); },
  target() { tone(660, 0.08, 'triangle', 0.06, 990); },
  lane() { tone(520, 0.1, 'sine', 0.06, 780); },
  ramp() { tone(440, 0.28, 'sine', 0.07, 1320); },
  spinner() { tone(990, 0.05, 'triangle', 0.04, 1200); },
  launch() { tone(180, 0.25, 'sawtooth', 0.05, 720); },
  drain() { tone(320, 0.5, 'sawtooth', 0.06, 60); },
  multiball() { tone(523, 0.12, 'square', 0.06, 784); tone(784, 0.16, 'square', 0.06, 1046); },
  gameOver() { tone(392, 0.3, 'triangle', 0.06, 196); },
};
