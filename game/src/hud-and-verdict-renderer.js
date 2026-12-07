const HUD_STAGE = document.querySelector('#stage');
const HUD_SCENE = document.querySelector('#scene');
const HUD_CANVAS = document.querySelector('#room-art');
const hud = selector => document.querySelector(selector);

function hudButton(label, action, value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset[action] = value;
  return button;
}

function renderWatchReadout(night) {
  const counts = progressCounts(night);
  const clock = hud('#clock');
  clock.textContent = watchClock(night);
  clock.dateTime = watchClock(night);
  clock.classList.toggle('dawn', Boolean(night.verdict));
  if (night.verdict) {
    const dawn = document.createElement('small');
    dawn.textContent = 'DAWN';
    clock.append(dawn);
  }
  hud('#lamp-value').textContent = `${night.lamp}%`;
  hud('#lamp-fill').style.width = `${night.lamp}%`;
  hud('#clue-count').innerHTML = `CLUES <b>${counts.clues}/6</b>`;
  hud('#dilemma-count').innerHTML = `DILEMMAS <b>${counts.dilemmas}/4</b>`;
  hud('#recall-count').innerHTML = `RECALLS <b>${counts.memories}/6</b>`;
  hud('#subtitle').textContent = STORY_SUBTITLE;
}

function renderRoomControls(night, hover, capture) {
  const room = LIGHTHOUSE_ROOMS[night.room];
  HUD_SCENE.style.setProperty('--accent', room.accent);
  hud('#scene-name').textContent = room.name;
  const exits = hud('#rooms');
  exits.hidden = Boolean(capture || night.verdict);
  exits.replaceChildren(...ROOM_ORDER.map(id => {
    const button = hudButton(LIGHTHOUSE_ROOMS[id].name, 'room', id);
    if (id === night.room) button.setAttribute('aria-current', 'location');
    return button;
  }));
  hud('#tools').hidden = Boolean(capture || night.verdict);
  hud('#sound').textContent = night.muted ? 'Muted · M' : 'Sound · M';
  hud('#mara-tube').hidden = Boolean(capture || night.verdict) || night.room === 'lantern';
  hud('#hotspots').replaceChildren(...room.hotspots.map((hotspot, index) => {
    const [x, y] = night.verdict ? DAWN_HOTSPOT_LAYOUT[index] : paintedHotspotPosition(night, hotspot);
    const button = hudButton(hotspot.label, 'hotspot', String(index));
    button.className = 'hotspot';
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
    button.disabled = Boolean(night.verdict);
    if (hotspot.id === 'chart-box' && !night.openedChart) button.setAttribute('aria-label', 'Locked Chart Box');
    return button;
  }));
  renderCursorAnswer(night, hover);
}

function renderCursorAnswer(night, hover) {
  const hotspot = roomHotspots(night)[hover];
  const landing = night.landing;
  const text = hotspot ? hotspotPrompt(night, hotspot) : '';
  const canShow = !night.verdict && !sceneBandOpen(night);
  const pill = hud('#cursor-pill');
  const clue = hud('#clue-pill');
  pill.hidden = !canShow || !text;
  clue.hidden = !canShow || !landing || Boolean(hotspot);
  if (text) pill.textContent = text.toUpperCase();
  if (landing) {
    clue.replaceChildren(...landing.map(({ count, label }) => {
      const entry = document.createElement('span');
      entry.textContent = `+CLUE ${count}/6: ${label}`.toUpperCase().replace('KHZ', 'kHz');
      return entry;
    }));
  }
  for (const button of hud('#hotspots').children) {
    const active = Number(button.dataset.hotspot) === hover;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-description', text);
    else button.removeAttribute('aria-description');
  }
}

function renderDialogueAndInventory(night, capture) {
  const { speaker, body } = night.line;
  hud('#speaker').textContent = speaker;
  hud('#speech-line').textContent = `“${body}”`;
  const recall = hud('#memory-pill');
  recall.hidden = speaker !== 'Mara';
  if (!recall.hidden) recall.textContent = maraRecallPill(night);
  const buttons = carriedItems(night).map((id, index) => {
    const item = INVENTORY_ITEMS[id];
    const button = hudButton('', 'item', id);
    button.className = 'item';
    button.setAttribute('aria-pressed', String(night.selected === id));
    button.title = item.use;
    button.disabled = Boolean(night.verdict);
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 60;
    canvas.setAttribute('aria-hidden', 'true');
    paintEvidenceIcon(canvas, id);
    const label = document.createElement('span');
    label.textContent = item.label;
    const number = document.createElement('kbd');
    number.textContent = `${index + 1}`;
    button.append(canvas, label);
    if (!capture) button.append(number);
    return button;
  });
  if (!buttons.length) {
    const empty = document.createElement('span');
    empty.className = 'empty-bag';
    empty.textContent = 'No items carried';
    buttons.push(empty);
  }
  hud('#items').replaceChildren(...buttons);
}

function renderClueBook(night) {
  const book = hud('#clue-book');
  book.hidden = !night.panel || Boolean(night.verdict);
  if (book.hidden) return;
  const heading = document.createElement('h2');
  heading.textContent = `Clue Ledger · ${night.clues.size}/6`;
  const close = hudButton('Close', 'command', 'clues');
  close.className = 'close-panel';
  const list = document.createElement('ol');
  for (const [id, clue] of Object.entries(CLUE_LEDGER)) {
    const entry = document.createElement('li');
    const name = document.createElement('b');
    const discovered = night.clues.has(id);
    name.textContent = discovered ? clue.label : 'Undiscovered';
    entry.append(name);
    if (discovered) entry.append(clue.note);
    else entry.className = 'undiscovered';
    list.append(entry);
  }
  book.replaceChildren(heading, close, list);
}

function dilemmaConsequence(night, option) {
  if (option.unavailable) return option.item ? 'At the furnace' : 'Requires a red flare';
  const burn = night.inventory.has(option.item) ? INVENTORY_ITEMS[option.item].burn : 0;
  const gain = (option.gain ?? 0) + burn;
  const unchanged = night.dilemmas[night.choice.id] === option.memory;
  const lampAfter = unchanged ? night.lamp : Math.max(0, Math.min(100, night.lamp - LAMP_PER_MOVE + gain));
  const consequence = {
    kept: 'LOG ON RECORD',
    burned: 'LOG TO ASH',
    lamp: 'RADIO DARK',
    radio: 'RADIO LIVE',
    fired: 'FLARE SPENT · HALCYON WARNED',
    held: 'FLARE KEPT · NO WARNING',
    exposed: 'SEAL ON RECORD',
    ash: 'SEAL TO ASH',
  }[option.memory];
  return `LAMP ${night.lamp}%→${lampAfter}% · ${consequence}`;
}

function renderDilemmaChoices(night) {
  const panel = hud('#dilemma');
  panel.hidden = !night.choice;
  if (!night.choice) return;
  const heading = document.createElement('h2');
  heading.textContent = LIGHTHOUSE_DILEMMAS[night.choice.id].title;
  const line = document.createElement('p');
  const turns = DAWN_TURN - night.turns;
  const clueIds = new Set(['bearing', 'channel', ...night.clues]);
  const clues = [...clueIds].filter(id => night.clues.has(id)).slice(0, 2)
    .map(id => CLUE_LEDGER[id].label.replace(/^(Bearing|Channel) /, ''));
  const stakes = [`${turns} ${turns === 1 ? 'turn' : 'turns'} to ${watchClock({ turns: DAWN_TURN })} Inquiry`];
  if (clues.length) stakes.push(`Story clues: ${clues.join(' & ')}`);
  stakes.push('Mara remembers your choice.');
  line.textContent = stakes.join(' · ');
  const controls = document.createElement('div');
  controls.className = 'choice-options';
  for (const [index, option] of night.choice.options.entries()) {
    const button = hudButton('', 'choice', String(index));
    button.className = 'choice-card';
    button.classList.toggle('active', index === night.choice.focus);
    button.disabled = Boolean(option.unavailable);
    const label = document.createElement('span');
    label.className = 'choice-label';
    label.textContent = option.label;
    const effect = document.createElement('span');
    effect.className = 'choice-effect';
    effect.textContent = dilemmaConsequence(night, option);
    button.append(label, effect);
    controls.append(button);
  }
  const back = hudButton('Back', 'command', 'cancel');
  back.className = 'close-panel';
  panel.replaceChildren(heading, line, controls, back);
}

function renderDawnVerdict(night, capture) {
  const card = hud('#verdict');
  card.hidden = !night.verdict;
  if (!night.verdict) return;
  const title = document.createElement('h2');
  title.textContent = 'Dawn Inquiry Ledger';
  const verdict = document.createElement('p');
  verdict.id = 'ending';
  verdict.textContent = DAWN_ENDINGS[night.verdict.ending].label;
  const tally = document.createElement('dl');
  tally.className = 'tally';
  for (const [label, value, qualifier] of inquiryTally(night)) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const figure = document.createElement('dd');
    if (qualifier) {
      const status = document.createElement('small');
      status.textContent = qualifier.toUpperCase();
      figure.append(status);
    }
    if (label === 'Evidence burned') {
      const stamp = document.createElement('small');
      stamp.className = 'evidence-stamp';
      stamp.classList.toggle('burned', night.burned.size > 0);
      stamp.textContent = night.burned.size ? 'BURNED' : 'KEPT';
      figure.append(stamp);
    }
    figure.append(value);
    row.append(term, figure);
    tally.append(row);
  }
  const restart = hudButton('Restart · R', 'command', 'restart');
  restart.id = 'restart';
  card.replaceChildren(title, verdict, tally);
  if (!capture) card.append(restart);
}

function renderAdventureHud(night, hover, capture) {
  HUD_STAGE.classList.toggle('shot', Boolean(capture));
  HUD_STAGE.classList.toggle('result', Boolean(night.verdict));
  renderWatchReadout(night);
  renderRoomControls(night, hover, capture);
  renderDialogueAndInventory(night, capture);
  renderClueBook(night);
  renderDilemmaChoices(night);
  renderDawnVerdict(night, capture);
}
