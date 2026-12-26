// Tidewarden boot: size the canvas, wire input, stage a screenshot scene when the URL asks
// for one (?shot=cover|boss|voyage|chart), otherwise start at the Warden's Overlook and run
// the fixed-step world loop with the title card over the golden-hour vista.
import { createGame } from './game.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import { SHOT_NAMES } from './config.js';

const canvas = document.getElementById('tidewarden-canvas');
const status = document.getElementById('tidewarden-status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const game = createGame(canvas);
const input = new Input(canvas);
input.cameraYaw = game.state.cameraYaw;
input.cameraPitch = game.state.cameraPitch;
input.cameraDistance = game.state.cameraDistance;

if (shot && SHOT_NAMES.includes(shot)) {
  stageShot(game.state, shot);
  input.cameraYaw = game.state.cameraYaw;
  status.textContent = `Tidewarden screenshot scene: ${shot}`;
} else {
  game.toast('Welcome to the Ember Tide. Follow the gold route dots to Lanternwick.');
  status.textContent = 'Tidewarden: WASD to walk, drag to look, M for the chart, H for help.';
}

let lastTimestamp = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
let saveTimer = 0;
let shotFramesLeft = shot ? 4 : Infinity;

function frame(timestamp) {
  // A staged screenshot scene is frozen: render a few frames so particles settle,
  // then stop the loop and leave the final frame on screen for capture.
  if (shot) {
    game.render();
    shotFramesLeft--;
    if (shotFramesLeft > 0) requestAnimationFrame(frame);
    return;
  }
  const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    game.update(STEP, input);
    input.endFrame();
    accumulator -= STEP;
  }
  game.render();
  saveTimer += elapsed;
  if (saveTimer > 20 && !shot) {
    saveTimer = 0;
    game.save();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
