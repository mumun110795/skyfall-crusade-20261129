export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false, attack: false };
  let actions = 0;
  let slot = -1;
  let purify = false;

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (/^Digit[1-9]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    if (event.code === 'KeyF' && !event.repeat) purify = true;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) { mouse.dig = true; mouse.attack = true; }
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    mouse,
    moveX() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    moveZ() {
      const up = held.has('KeyW') || held.has('ArrowUp');
      const down = held.has('KeyS') || held.has('ArrowDown');
      return (down ? 1 : 0) - (up ? 1 : 0);
    },
    jump() { return held.has('Space'); },
    dash() { return held.has('ShiftLeft') || held.has('ShiftRight'); },
    takeSlot() { const t = slot; slot = -1; return t; },
    takeClicks() {
      const clicks = { dig: mouse.dig, place: mouse.place, attack: mouse.attack };
      mouse.dig = false; mouse.place = false; mouse.attack = false;
      return clicks;
    },
    takeActions() { const t = actions; actions = 0; return t; },
    takePurify() { const t = purify; purify = false; return t; },
  };
}