const LIGHTHOUSE_DILEMMAS = {
  log: {
    title: 'Logbook Fate', question: 'Can the court hear what the fire eats?',
    options: [
      { label: 'Keep the log', memory: 'kept', line: 'I’ll tell the court you kept the torn log.' },
      { label: 'Burn the log', memory: 'burned', line: 'The lamp swells. I watched the log turn to ash.', item: 'torn-log' },
    ],
  },
  route: {
    title: 'Valve Route', question: 'One pipe holds. Which one gets the pressure?',
    options: [
      { label: 'Main lamp +35%', memory: 'lamp', line: 'Pressure to the lamp. The wireless falls quiet.', gain: 35 },
      { label: 'Wireless radio', memory: 'radio', line: 'I hear a carrier. Now find the captain’s channel.' },
    ],
  },
  signal: {
    title: 'Storm Signal', question: 'Harbor orders say silence. Halcyon flashes again.',
    options: [
      { label: 'Fire red flare', memory: 'fired', line: 'Halcyon saw the flare. She’s swinging clear.' },
      { label: 'Hold the flare', memory: 'held', line: 'She’s passing the buoy. I can’t see her turn.' },
    ],
  },
  seal: {
    title: 'Harbor Seal', question: 'Put the harbor master’s seal on record or in ash?',
    options: [
      { label: 'Entrust to Mara', memory: 'exposed', line: 'I’ll carry his seal to the inquiry.' },
      { label: 'Burn the letter', memory: 'ash', line: 'His seal is ash. I can still name what I saw.', item: 'wax-letter' },
    ],
  },
};

function openDilemma(night, id) {
  const previous = night.dilemmas[id];
  const revisable = (id === 'log' && previous === 'kept') || (id === 'seal' && previous === 'exposed');
  if (previous && !(revisable && night.room === 'cellar')) {
    speak(night, LIGHTHOUSE_DILEMMAS[id].options.find(option => option.memory === previous).line, 'Mara');
    return false;
  }
  const dilemma = LIGHTHOUSE_DILEMMAS[id];
  const options = dilemma.options.map(option => ({
    ...option,
    unavailable: (option.item && night.room !== 'cellar') || (option.memory === 'fired' && !night.inventory.has('flare')),
  }));
  night.choice = { id, options, focus: options[0].unavailable ? 1 : 0 };
  speak(night, dilemma.question, 'Mara');
  return false;
}

function burnEvidence(night, item) {
  const evidence = INVENTORY_ITEMS[item];
  if (!evidence?.burn || !night.inventory.has(item)) return 0;
  consumeEvidence(night, item);
  night.burned.add(item);
  return evidence.burn;
}

function resolveDilemma(night, index) {
  const choice = night.choice;
  const option = choice?.options[index];
  if (!option || option.unavailable) return false;
  const { id } = choice;
  const changed = night.dilemmas[id] !== option.memory;
  night.choice = null;
  night.dilemmas[id] = option.memory;
  witnessChoice(night, id, option.memory);
  let gain = option.gain ?? 0;
  if (option.item) gain += burnEvidence(night, option.item);
  if (id === 'route') night.radioRoute = option.memory === 'radio';
  if (option.memory === 'fired') {
    consumeEvidence(night, 'flare');
    night.firedFlare = true;
  }
  if (id === 'seal') night.entrustedSeal = option.memory === 'exposed';
  night.selected = null;
  speak(night, option.line, 'Mara', MARA_RECOLLECTIONS[option.memory]);
  return changed ? { gain } : false;
}
