// Keyboard and mouse for the warden: WASD movement, Shift sprint, Space jump and glide,
// E interact, F sword, R fish, C cook and craft, M chart, J journal, B trade, Q eat,
// V whistle the cart, 1-3 shrine runes, drag to orbit the camera, wheel to zoom.
import { KEYS, CAMERA } from './config.js';
import { clamp } from './random.js';

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.cameraYaw = Math.PI * 0.82;
    this.cameraPitch = 0.42;
    this.cameraDistance = CAMERA.followDistance;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressed.add(event.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.down.delete(event.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', (event) => {
      this.dragging = true;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const dx = event.clientX - this.lastX;
      const dy = event.clientY - this.lastY;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.cameraYaw -= dx * CAMERA.mouseSensitivity;
      this.cameraPitch = clamp(this.cameraPitch + dy * CAMERA.mouseSensitivity * 0.8, CAMERA.minPitch, CAMERA.maxPitch);
    });
    const release = () => { this.dragging = false; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.cameraDistance = clamp(this.cameraDistance + Math.sign(event.deltaY) * 4, CAMERA.wheelZoomMin, CAMERA.wheelZoomMax);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }
  held(action) {
    return KEYS[action].some((code) => this.down.has(code));
  }
  tapped(action) {
    return KEYS[action].some((code) => this.pressed.has(code));
  }
  moveAxis() {
    let x = 0, z = 0;
    if (this.held('forward')) z += 1;
    if (this.held('back')) z -= 1;
    if (this.held('right')) x += 1;
    if (this.held('left')) x -= 1;
    const length = Math.hypot(x, z);
    return length > 0 ? { x: x / length, z: z / length } : { x: 0, z: 0 };
  }
  endFrame() {
    this.pressed.clear();
  }
}
