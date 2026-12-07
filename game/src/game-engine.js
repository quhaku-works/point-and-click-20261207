const SCREENSHOT_WATCHES = {
  cover: [
    ['room', 'cellar'], ['item', 'oilcan'], ['use', 'locker'],
    ['item', 'wrench'], ['use', 'valve'], ['choice', 1],
    ['room', 'desk'], ['item', 'torn-log'], ['use', 'captains-log'], ['use', 'chart-box'],
    ['command', 'wait'], ['command', 'wait'], ['room', 'cellar'],
    ['item', 'torn-log'], ['use', 'furnace'], ['focus', 1],
  ],
  explore: [
    ['room', 'cellar'], ['item', 'oilcan'], ['use', 'locker'],
    ['item', 'wrench'], ['use', 'valve'], ['choice', 0],
    ['room', 'desk'], ['item', 'torn-log'], ['use', 'captains-log'], ['use', 'chart-box'],
    ['room', 'lantern'], ['item', 'flare'], ['use', 'shutter'], ['choice', 0],
    ['command', 'wait'], ['command', 'wait'], ['command', 'wait'], ['use', 'shutter'],
    ['item', 'prism'], ['use', 'lens', .07],
  ],
  dialogue: [
    ['room', 'cellar'], ['item', 'oilcan'], ['use', 'locker'],
    ['item', 'wrench'], ['use', 'valve'], ['choice', 1],
    ['room', 'desk'], ['item', 'torn-log'], ['use', 'captains-log'], ['use', 'chart-box'],
    ['room', 'cellar'], ['item', 'torn-log'], ['use', 'furnace'], ['choice', 1],
    ['room', 'desk'], ['command', 'mara-tube'], ['hover', 'radio'],
  ],
  result: [
    ['room', 'desk'], ['item', 'torn-log'], ['use', 'captains-log'], ['use', 'chart-box'],
    ['room', 'lantern'], ['item', 'prism'], ['use', 'lens'],
    ['room', 'cellar'], ['use', 'locker'], ['item', 'oilcan'], ['use', 'locker'],
    ['item', 'wrench'], ['use', 'valve'], ['choice', 1], ['use', 'furnace'], ['choice', 0],
    ['item', 'wax-letter'], ['use', 'furnace'], ['choice', 1], ['room', 'desk'], ['use', 'radio'],
    ['room', 'lantern'], ['item', 'flare'], ['use', 'shutter'], ['choice', 0], ['command', 'wait'],
  ],
};

const BLACKOUT_HINT = 'Lamp out. Burn evidence in the cellar for +30%.';
const watchQuery = new URLSearchParams(location.search);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const watchSeed = Number(watchQuery.get('seed')) || 1;
let night = startNight();
let watchAudio;
let paintRequested = false;
let replayingWatch = false;
const frame = {
  keeperX: LIGHTHOUSE_ROOMS.lantern.start, walk: null, stride: 0,
  seed: watchSeed, capture: null, motion: !reducedMotion.matches, time: 0, hover: null,
};

function loadScreenshotWatch(name) {
  if (!Object.hasOwn(SCREENSHOT_WATCHES, name)) return;
  replayingWatch = true;
  for (const [action, value, walkFraction] of SCREENSHOT_WATCHES[name]) {
    switch (action) {
      case 'room': goToRoom(value); break;
      case 'item': toggleCarriedItem(value); break;
      case 'choice': confirmWatchChoice(value); break;
      case 'focus': changeWatchFocus(value); break;
      case 'command': runWatchCommand(value); break;
      case 'use': useFocusedHotspot(roomHotspots(night).findIndex(hotspot => hotspot.id === value), walkFraction); break;
      case 'hover': hoverHotspot(roomHotspots(night).findIndex(hotspot => hotspot.id === value)); break;
    }
  }
  replayingWatch = false;
  frame.capture = name;
}

function watchChime(kind) {
  if (night.muted || replayingWatch || frame.capture) return;
  try {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    watchAudio ??= new Audio();
    if (watchAudio.state === 'suspended') void watchAudio.resume().catch(() => {});
    const at = watchAudio.currentTime;
    const notes = { clue: [440, 657], step: [236], dry: [176], dawn: [294, 392, 587] }[kind];
    notes.forEach((frequency, i) => {
      const start = at + i * .08;
      const oscillator = watchAudio.createOscillator();
      const envelope = watchAudio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * .92, start + .13);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(.085, start + .021);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .15);
      oscillator.connect(envelope).connect(watchAudio.destination);
      oscillator.start(start);
      oscillator.stop(start + .155);
    });
  } catch {
    // Audio is optional on browsers that block or lack a sound device.
  }
}

function paintWatchFrame(timestamp) {
  paintRequested = false;
  frame.time = timestamp;
  animateKeeperWalk(frame, timestamp);
  renderPaintedScene(HUD_CANVAS, night, frame);
  if (frame.walk || (!frame.capture && frame.motion && !night.verdict && night.room !== 'desk')) requestWatchPaint();
}

function requestWatchPaint() {
  if (paintRequested || replayingWatch) return;
  paintRequested = true;
  requestAnimationFrame(paintWatchFrame);
}

function refreshNight() {
  if (replayingWatch) return;
  renderAdventureHud(night, frame.hover, frame.capture);
  requestWatchPaint();
}

function finishWatchAction(outcome) {
  if (outcome) {
    const lampWasLit = night.lamp > 0;
    if (advanceWatch(night, outcome.gain)) {
      dawnInquiry(night);
      watchChime('dawn');
    } else {
      if (lampWasLit && night.lamp === 0) speak(night, BLACKOUT_HINT);
      watchChime(night.landing ? 'clue' : 'step');
    }
  } else if (!night.choice) {
    watchChime('dry');
  }
  frame.hover = null;
  refreshNight();
}

function goToRoom(room) {
  if (night.verdict || frame.capture || night.choice || night.panel || room === night.room) return;
  frame.walk = null;
  frame.stride = 0;
  frame.hover = null;
  frame.keeperX = LIGHTHOUSE_ROOMS[room].start;
  night.room = room;
  night.visited.add(room);
  night.focus = 0;
  night.landing = null;
  const arrivals = {
    lantern: 'The storm shutters strain against the wind.',
    desk: 'The captain left his log under the desk lamp.',
    cellar: 'One pipe feeds the lamp. One feeds the wireless.',
  };
  speak(night, arrivals[room]);
  refreshNight();
}

function useFocusedHotspot(index, walkFraction) {
  if (night.verdict || frame.capture || night.choice || night.panel) return;
  const hotspot = roomHotspots(night)[index];
  if (!hotspot) return;
  night.focus = index;
  night.landing = null;
  frame.hover = index;
  if (!replayingWatch) renderCursorAnswer(night, index);
  const instant = walkFraction === undefined && (replayingWatch || reducedMotion.matches);
  walkToHotspot(frame, hotspot, () => finishWatchAction(actAtHotspot(night, hotspot.id)), instant);
  if (walkFraction !== undefined && frame.walk) {
    const walk = frame.walk;
    // Capture the real walking pose before the arrival action uses the item.
    clearTimeout(walk.timer);
    animateKeeperWalk(frame, walk.time + walk.duration * walkFraction);
    frame.walk = null;
  }
  requestWatchPaint();
}

function runWatchCommand(command) {
  if (command === 'restart') {
    const muted = night.muted;
    night = startNight();
    night.muted = muted;
    Object.assign(frame, { capture: null, hover: null, walk: null, stride: 0, keeperX: LIGHTHOUSE_ROOMS.lantern.start });
    refreshNight();
    return;
  }
  if (command === 'sound') {
    night.muted = !night.muted;
    refreshNight();
    return;
  }
  if (frame.capture || night.verdict) return;
  if (command === 'cancel') {
    if (night.choice) night.choice = null;
    else if (night.panel) night.panel = false;
    else night.selected = null;
    frame.walk = null;
    frame.stride = 0;
    refreshNight();
    return;
  }
  if (night.choice) return;
  if (command === 'clues') {
    night.panel = !night.panel;
    frame.walk = null;
    frame.stride = 0;
    refreshNight();
    return;
  }
  if (night.panel) return;
  if (command === 'mara-tube') {
    if (night.room === 'lantern') useFocusedHotspot(2);
    else {
      frame.walk = null;
      frame.stride = 0;
      night.landing = null;
      finishWatchAction(talkToMara(night));
    }
  }
  if (command === 'wait') {
    frame.walk = null;
    frame.stride = 0;
    night.landing = null;
    speak(night, night.lamp === 0 ? BLACKOUT_HINT : 'Another ten minutes. The wick draws more oil.');
    finishWatchAction({});
  }
}

function confirmWatchChoice(index) {
  if (!night.choice || night.choice.options[index]?.unavailable) return;
  finishWatchAction(resolveDilemma(night, index));
}

function changeWatchFocus(direction) {
  if (night.verdict || frame.capture || night.panel) return;
  if (night.choice) {
    const next = 1 - night.choice.focus;
    if (!night.choice.options[next].unavailable) night.choice.focus = next;
    if (!replayingWatch) renderDilemmaChoices(night);
    return;
  }
  const count = roomHotspots(night).length;
  night.focus = (night.focus + direction + count) % count;
  frame.hover = night.focus;
  renderCursorAnswer(night, frame.hover);
  requestWatchPaint();
}

function toggleCarriedItem(item) {
  if (night.verdict || frame.capture || night.choice || night.panel || !item) return;
  frame.walk = null;
  frame.stride = 0;
  selectEvidence(night, item);
  if (!replayingWatch) {
    renderDialogueAndInventory(night);
    renderCursorAnswer(night, frame.hover);
  }
  requestWatchPaint();
}

function hoverHotspot(index) {
  if (frame.capture || night.verdict || night.choice) return;
  frame.hover = index;
  if (!replayingWatch) renderCursorAnswer(night, index);
  requestWatchPaint();
}

function fitAdventureStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  HUD_STAGE.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

installAdventureInput(HUD_STAGE, {
  room: goToRoom,
  exit: direction => goToRoom(exitRoom(night.room, direction)),
  hover: hoverHotspot,
  use: useFocusedHotspot,
  item: toggleCarriedItem,
  slot: index => toggleCarriedItem(carriedItems(night)[index]),
  choice: confirmWatchChoice,
  command: runWatchCommand,
  focus: changeWatchFocus,
  activate() {
    if (night.choice) confirmWatchChoice(night.choice.focus);
    else if (night.verdict) runWatchCommand('restart');
    else if (night.panel) runWatchCommand('clues');
    else useFocusedHotspot(night.focus);
  },
});

loadScreenshotWatch(watchQuery.get('shot'));
addEventListener('resize', fitAdventureStage);
reducedMotion.addEventListener('change', () => {
  frame.motion = !reducedMotion.matches;
  requestWatchPaint();
});
fitAdventureStage();
refreshNight();
renderPaintedScene(HUD_CANVAS, night, frame);
