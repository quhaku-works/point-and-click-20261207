const MARA_RECOLLECTIONS = {
  kept: 'Kept Log', burned: 'Burned Log', radio: 'Powered Radio', lamp: 'Powered Lamp',
  fired: 'Fired Flare', held: 'Held Flare', prism: 'Fixed Prism',
  exposed: 'Exposed Seal', ash: 'Burned Seal', trust: 'Dawn Trust', dissent: 'Dawn Dissent',
};

function witnessChoice(night, subject, memory) {
  night.memories[subject] = memory;
}

function maraRecallPill(night) {
  if (night.line.recall) return `Recalls: ${night.line.recall}`;
  const memories = MEMORY_IDS.map(id => MARA_RECOLLECTIONS[night.memories[id]]).filter(Boolean);
  if (!memories.length) return 'Recalls: 0/6';
  return `Recalls: ${memories.slice(-2).join(' · ')}`;
}

function speak(night, body, speaker = 'Silas', recall) {
  night.line = { speaker, body, recall };
}

function talkToMara(night) {
  const turn = night.maraTalks++;
  if (night.selected === 'wax-letter') {
    return openDilemma(night, 'seal');
  }
  if (night.selected === 'torn-log' && !night.dilemmas.log) {
    return openDilemma(night, 'log');
  }
  if (night.selected) {
    speak(night, INVENTORY_ITEMS[night.selected].use, 'Mara');
    return false;
  }
  const next = !night.openedLocker ? 'Salt seized the locker. Look for oil in your bag.'
    : !night.dilemmas.route ? 'Use the wrench on the collar, then pick a pipe.'
    : !night.clues.has('bearing') && !night.burned.has('torn-log') ? 'Match your torn page to the one on the desk.'
    : night.clues.has('bearing') && !night.openedChart ? 'The chart lock is set by a reef bearing.'
    : night.inventory.has('prism') && !night.fixedPrism ? 'Try the brass prism in the empty lens socket.'
    : !night.dilemmas.signal ? 'Answer the flashes at the shutter with a flare.'
    : night.radioRoute && !night.heardConfession && night.clues.has('channel') ? 'Tune the radio. I’ll take down every word.'
    : night.inventory.has('wax-letter') && !night.dilemmas.seal ? 'Show me the letter so I can witness the seal.'
    : 'We can stand watch until the inquiry at five.';
  const reaction = night.memories.seal === 'ash' ? 'I can still tell the court what went in the grate.'
    : night.memories.seal === 'exposed' ? 'I can name the seal. I saw whose wax it was.'
    : night.memories.signal === 'fired' ? 'I saw Halcyon turn when your flare went up.'
    : night.memories.signal === 'held' ? 'I heard her horn after we let the flare go cold.'
    : night.memories.log === 'burned' ? 'I watched the pages curl. I won’t say they didn’t.'
    : night.memories.log === 'kept' ? 'You kept the log. I’ll tell them I saw it whole.'
    : night.memories.route === 'radio' ? 'The wireless is warm. I can hear the reef now.'
    : night.memories.route === 'lamp' ? 'You chose the lamp. I’ll watch the beam with you.'
    : 'Someone cut the buoy chain. Storms don’t use saws.';
  speak(night, turn % 2 === 0 ? reaction : next, 'Mara');
  return false;
}
