// Keyboard and pointer input. Held keys steer and thrust; one-shot presses (start,
// pause, mute, restart, scan) are queued as bit flags and taken once by the loop, so
// a press between two frames is never lost and never counted twice. Clicks land as
// canvas coordinates the screens turn into button presses.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_SCAN = 16;
export const ACTION_ROUTE = 32;
export const ACTION_LAND = 64;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const BOOST = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Enter']);
const SCAN_KEYS = new Set(['KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);
const ROUTE = new Set(['KeyQ']);
const LAND = new Set(['KeyL']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let boost = false;
  let scanHeld = false;
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    // Space both holds boost and confirms, so the same key starts the survey from
    // the title and burns the boost once flying.
    if (BOOST.has(event.code)) boost = true;
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (SCAN_KEYS.has(event.code)) {
      scanHeld = true;
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (ROUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ROUTE;
    } else if (LAND.has(event.code)) {
      if (!event.repeat) actions |= ACTION_LAND;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (BOOST.has(event.code)) boost = false;
    else if (SCAN_KEYS.has(event.code)) scanHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false; boost = false; scanHeld = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Steering -1..1, throttle 0..1, braking, boost and scan, from the keys held now.
     *  rx/ry are the same arrows as a rover drive: on the surface Up/Down drive
     *  forward/back instead of thrusting/braking. */
    drive() {
      return {
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        throttle: up ? 1 : 0,
        braking: down,
        boost,
        scan: scanHeld,
        rx: (right ? 1 : 0) - (left ? 1 : 0),
        ry: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click in canvas coordinates, if any, and clears it. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
