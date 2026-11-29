// EMBER CLASH — keyboard + mouse state, per-player bindings.
// The game reads this module's `pressed` set each frame; nothing else
// touches key events directly, so rebinding is a one-line change here.
export const KEYS = {
  player1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    light: 'KeyF',
    heavy: 'KeyG',
    special: 'KeyH',
  },
  player2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    light: 'Comma',
    heavy: 'Period',
    special: 'Slash',
  },
};

export const SYSTEM_KEYS = {
  pause: 'KeyP',
  mute: 'KeyM',
  confirm: 'Enter',
  confirmAlt: 'NumpadEnter',
  rematch: 'KeyR',
};

// Keys currently held down (e.code values).
export const held = new Set();
// Keys pressed since the last frame was consumed (edge-triggered).
const justPressed = new Set();
// Mouse position in canvas pixels, and clicks since last frame.
export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) justPressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    justPressed.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.clicked = true;
  });
}

// True only on the frame the key went down. Consumed by the game loop.
export function wasPressed(code) {
  return justPressed.has(code);
}

// Either confirm key (main Enter or the numpad's) went down this frame.
export function wasConfirmPressed() {
  return justPressed.has(SYSTEM_KEYS.confirm) || justPressed.has(SYSTEM_KEYS.confirmAlt);
}

export function endFrameInput() {
  justPressed.clear();
  mouse.clicked = false;
}

// Read one player's movement + attack intents from the live key state.
export function readPlayerInput(playerNumber) {
  const bindings = playerNumber === 1 ? KEYS.player1 : KEYS.player2;
  return {
    left: held.has(bindings.left),
    right: held.has(bindings.right),
    jump: wasPressed(bindings.jump),
    block: held.has(bindings.block),
    light: wasPressed(bindings.light),
    heavy: wasPressed(bindings.heavy),
    special: wasPressed(bindings.special),
  };
}
