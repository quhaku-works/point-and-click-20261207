const USE_KEYS = new Set(['Enter', ' ']);
const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', 'd']);
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'a']);

function walkToHotspot(frame, hotspot, action, reducedMotion) {
  if (frame.walk?.id === hotspot.id) {
    finishKeeperWalk(frame, frame.walk);
    return;
  }
  const distance = Math.abs(frame.keeperX - hotspot.foot);
  if (reducedMotion || distance < 14) {
    frame.walk = null;
    frame.keeperX = hotspot.foot;
    action();
    return;
  }
  const walk = {
    id: hotspot.id, from: frame.keeperX, to: hotspot.foot, time: performance.now(),
    duration: Math.min(365, 105 + distance * .36), action,
  };
  frame.walk = walk;
  walk.timer = setTimeout(() => finishKeeperWalk(frame, walk), walk.duration);
}

function finishKeeperWalk(frame, walk) {
  if (frame.walk !== walk) return;
  clearTimeout(walk.timer);
  frame.walk = null;
  frame.keeperX = walk.to;
  frame.stride = 0;
  walk.action();
}

function animateKeeperWalk(frame, timestamp) {
  const walk = frame.walk;
  if (!walk) return;
  const fraction = Math.max(0, Math.min(1, (timestamp - walk.time) / walk.duration));
  const eased = 1 - (1 - fraction) ** 2;
  frame.keeperX = walk.from + (walk.to - walk.from) * eased;
  frame.stride = Math.sin(fraction * 20) * 12;
  if (fraction >= 1) finishKeeperWalk(frame, walk);
}

function installAdventureInput(stage, actions) {
  let pointerHotspot = null;
  stage.addEventListener('pointermove', event => {
    const button = event.target.closest('[data-hotspot]');
    const hover = button ? Number(button.dataset.hotspot) : null;
    if (hover === pointerHotspot) return;
    pointerHotspot = hover;
    actions.hover(hover);
  });
  stage.addEventListener('pointerleave', () => {
    pointerHotspot = null;
    actions.hover(null);
  });
  stage.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const data = button.dataset;
    if (data.room) actions.room(data.room);
    if (data.hotspot !== undefined) actions.use(Number(data.hotspot));
    if (data.item) actions.item(data.item);
    if (data.choice !== undefined) actions.choice(Number(data.choice));
    const command = data.command ?? button.id;
    if (command) actions.command(command);
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    let action;
    if (USE_KEYS.has(key)) action = () => actions.activate();
    else if (NEXT_KEYS.has(key)) action = () => actions.focus(1);
    else if (PREVIOUS_KEYS.has(key)) action = () => actions.focus(-1);
    else if (key === 'Tab') action = () => actions.exit(event.shiftKey ? -1 : 1);
    else if (/^[1-6]$/.test(key)) action = () => actions.slot(Number(key) - 1);
    else {
      const command = { Escape: 'cancel', c: 'clues', m: 'sound', r: 'restart', w: 'wait', t: 'mara-tube' }[key];
      if (command) action = () => actions.command(command);
    }
    if (!action) return;
    event.preventDefault();
    if (!event.repeat || NEXT_KEYS.has(key) || PREVIOUS_KEYS.has(key)) action();
  });
}
