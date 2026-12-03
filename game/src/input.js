// Teluk Biru Grand Prix — input: keyboard and mouse, one place.
// The game is played with keyboard (arrows / WASD, Shift or Space for
// nitro) and mouse (menu buttons). Every key the game uses is listed here.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.onKey = null; // (code) => void, for one-shot keys
    this.onClick = null; // (x, y) => void, canvas coordinates

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.keys.add(e.code);
        if (this.onKey) this.onKey(e.code);
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  get up() {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW');
  }

  get down() {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS');
  }

  get left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  get right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  get nitro() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  get space() {
    return this.keys.has('Space');
  }

  // True once for the frame after a mouse press; main.js clears it.
  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }
}
