// STARFALL CHARTER — input.js
// One job: keyboard + mouse state. main.js reads `keys` and `mouse` each
// frame; this module only records what the player pressed.

export function makeInput() {
  return {
    keys: { up: false, down: false, left: false, right: false },
    pressed: {},          // edge-triggered keys, consumed by main.js each frame
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };
}

export function inputAttach(input) {
  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code] !== undefined) {
      input.keys[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (!e.repeat) input.pressed[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code] !== undefined) input.keys[keyMap[e.code]] = false;
  });
  window.addEventListener('mousemove', (e) => {
    input.mouse.x = e.clientX; input.mouse.y = e.clientY;
  });
  window.addEventListener('mousedown', (e) => {
    input.mouse.clicked = true;
    input.mouse.clickX = e.clientX; input.mouse.clickY = e.clientY;
  });
  window.addEventListener('blur', () => {
    input.keys.up = input.keys.down = input.keys.left = input.keys.right = false;
  });
}

export function inputConsumePress(input, code) {
  if (input.pressed[code]) { delete input.pressed[code]; return true; }
  return false;
}

export function inputEndFrame(input) {
  input.pressed = {};
  input.mouse.clicked = false;
}
