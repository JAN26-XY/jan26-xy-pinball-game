// NEON TIDE PINBALL — keyboard and mouse input.
// Z / Left arrow = left flipper, / (slash) / Right arrow = right flipper,
// Space / Down = hold to charge the plunger, release to launch.
// Mouse: press the left or right half of the table to flip; hold the plunger
// lane to charge. P pauses, M mutes, R restarts after game over.
export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.plungerHeld = false;
    this.plungerReleased = false; // one-frame flag, read then cleared
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
    this.mouseLeft = false;
    this.mouseRight = false;
    this.mouseLane = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e, true));
    window.addEventListener('pointerup', (e) => this.onPointer(e, false));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  onKey(e, down) {
    if (e.repeat) return;
    this.anyPressed = this.anyPressed || down;
    switch (e.code) {
      case 'KeyZ':
      case 'ArrowLeft':
      case 'ShiftLeft':
        this.left = down;
        break;
      case 'Slash':
      case 'ArrowRight':
      case 'ShiftRight':
        this.right = down;
        break;
      case 'Space':
      case 'ArrowDown':
        if (down && !this.plungerHeld) this.plungerHeld = true;
        if (!down && this.plungerHeld) {
          this.plungerHeld = false;
          this.plungerReleased = true;
        }
        e.preventDefault();
        break;
      case 'KeyP':
        if (down) this.pausePressed = true;
        break;
      case 'KeyM':
        if (down) this.mutePressed = true;
        break;
      case 'KeyR':
        if (down) this.restartPressed = true;
        break;
      default:
        break;
    }
  }

  onPointer(e, down) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    // The table occupies the left ~560px of the 1280x720 canvas; the plunger
    // lane is the table's right edge. Clicks elsewhere count as flippers.
    this.anyPressed = this.anyPressed || down;
    if (x > 480 && y > 480) {
      // Plunger lane area: hold to charge, release to launch.
      if (down) { this.mouseLane = true; this.plungerHeld = true; }
      else if (this.mouseLane) { this.mouseLane = false; this.plungerHeld = false; this.plungerReleased = true; }
      return;
    }
    if (x < 300) this.mouseLeft = down;
    else this.mouseRight = down;
    this.left = this.mouseLeft;
    this.right = this.mouseRight;
  }

  // Call once per frame after the game has read the one-frame flags.
  endFrame() {
    this.plungerReleased = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
  }
}
