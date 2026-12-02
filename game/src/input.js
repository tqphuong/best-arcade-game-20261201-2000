// Keyboard and mouse, read as one input. Arrows/WASD steer, Space (or Shift) dashes,
// P pauses, M mutes, Enter/Space/click confirms on the title and game-over screens.
// Holding the mouse button steers the ship toward the pointer instead of the keys.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

const CONFIRM_KEYS = new Set(['Enter', ' ']);
const PAUSE_KEYS = new Set(['p', 'P', 'Escape']);
const DASH_KEYS = new Set(['Shift', 'x', 'X']);

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseSeen = false;

  function keyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key);
    if (CONFIRM_KEYS.has(event.key)) actions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.key)) actions |= ACTION_PAUSE;
    if (DASH_KEYS.has(event.key)) actions |= ACTION_DASH;
    if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
  }

  function keyUp(event) {
    keys.delete(event.key);
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    mouseSeen = true;
  }

  function pointerDown(event) {
    pointer(event);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
  }

  function pointerUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointer);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** One-shot actions since the last call; reading them clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Steering: -1..1 on each axis from the keys, or toward the mouse while held. */
    steering() {
      if (mouseDown && mouseSeen) return { mouse: true, x: mouseX, y: mouseY };
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
      return { mouse: false, x, y };
    },
  };
}
