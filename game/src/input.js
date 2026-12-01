// Keyboard and pointer input. Held keys give a move direction; the mouse
// aims; holding Space or the mouse button fires. One-shot presses (start,
// restart, pause, shop buys) are queued as flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const BUY = new Set(['Digit1', 'Digit2', 'Digit3']);

export function createInput(target, canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let firing = false;
  let actions = 0;
  let buyKey = 0;
  let aimX = 640;
  let aimY = 200;

  function trackAim(event) {
    const rect = canvas.getBoundingClientRect();
    aimX = ((event.clientX - rect.left) / rect.width) * 1280;
    aimY = ((event.clientY - rect.top) / rect.height) * 720;
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (BUY.has(event.code)) {
      if (!event.repeat) buyKey = Number(event.code.slice(-1));
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false; firing = false;
  });
  canvas.addEventListener('pointermove', trackAim);
  canvas.addEventListener('pointerdown', (event) => {
    trackAim(event);
    firing = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { firing = false; });

  return {
    move() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    aim() { return { x: aimX, y: aimY }; },
    isFiring() { return firing; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeBuy() {
      const taken = buyKey;
      buyKey = 0;
      return taken;
    },
  };
}
