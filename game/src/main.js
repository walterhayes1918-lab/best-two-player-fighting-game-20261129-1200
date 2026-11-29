// EMBER CLASH — bootstrap and game loop.
// Wires the canvas, the input listeners and the match together, then
// runs a requestAnimationFrame loop at the display's refresh rate.
// A ?shot=<name> URL parameter freezes the game into a deterministic
// screenshot scene instead of starting at the title screen.
import { CONFIG } from './config.js';
import { Game } from './game.js';
import { applyShot, SHOT_NAMES } from './shots.js';
import { attachInput, endFrameInput } from './input.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

attachInput(canvas);

const game = new Game(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && SHOT_NAMES.includes(shot)) {
  applyShot(game, shot);
}

// Expose the live game for debugging and for the screenshot scenes.
window.emberClash = game;

let lastTime = 0;
function loop(timestamp) {
  // A hidden tab gets no simulation steps; the frame still draws on return.
  if (document.hidden) {
    window.requestAnimationFrame(loop);
    return;
  }
  const delta = timestamp - lastTime;
  lastTime = timestamp;
  // Clamp huge frame gaps (tab switches) so the simulation never leaps.
  if (delta < 250) game.update();
  game.draw();
  endFrameInput();
  window.requestAnimationFrame(loop);
}
window.requestAnimationFrame(loop);
