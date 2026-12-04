// STARFALL DRIFT — keyboard and mouse.
// One job: turn browser events into a held-keys set and edge presses.

const THRUST_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function onKeyDown(e) {
    if (THRUST_KEYS.includes(e.code) || e.code === 'Space') e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onClick(e) {
    onMouseMove(e);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  return {
    keys,
    pressed,
    mouse,
    // True while the key is held.
    held(code) { return keys.has(code); },
    // True once, for the frame after the key went down.
    wasPressed(code) { return pressed.has(code); },
    // Call at the end of each frame: edges are one-frame only.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
