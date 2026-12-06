function useRustedLocker(night, item) {
  if (night.openedLocker) {
    speak(night, 'The locker is empty. The wrench fits the valve.');
    return false;
  }
  if (item === 'oilcan') {
    recordClues(night, 'latch');
    night.openedLocker = true;
    consumeEvidence(night, item);
    night.inventory.add('wrench');
    night.inventory.add('flare');
    speak(night, 'The latch lifts. A wrench and a red flare.');
    return {};
  }
  if (!night.clues.has('latch')) {
    recordClues(night, 'latch');
    speak(night, 'The latch is salt-seized. A little oil might do.');
    return {};
  }
  speak(night, 'The latch wants oil. I have a can in my bag.');
  return false;
}

function crossCheckCaptainsLog(night, item) {
  if (night.clues.has('bearing')) {
    speak(night, 'REEF-4 for the chart. 412 kHz for the captain.');
    return false;
  }
  if (item === 'torn-log') {
    recordClues(night, 'bearing', 'channel');
    night.selected = null;
    speak(night, 'The edges fit. REEF-4, and 412 kHz under it.');
    return {};
  }
  speak(night, night.burned.has('torn-log') ? 'I burned the only corner that fills this gap.' : 'A corner is torn out. It looks like my scrap.');
  return false;
}

function unlockChartBox(night) {
  if (night.openedChart) {
    speak(night, 'A prism and the harbor seal. Hidden together.');
    return false;
  }
  if (!night.clues.has('bearing')) {
    speak(night, 'A reef bearing opens it. Look in the logbook.');
    return false;
  }
  night.openedChart = true;
  night.inventory.add('prism');
  night.inventory.add('wax-letter');
  recordClues(night, 'seal');
  speak(night, 'REEF-4. Inside, a brass prism and a wax letter.');
  return {};
}

function tuneWireless(night) {
  if (!night.dilemmas.route) {
    speak(night, 'No carrier. Route pressure to the wireless first.');
    return false;
  }
  if (!night.radioRoute) {
    speak(night, 'The lamp has the pressure. The set stays cold.');
    return false;
  }
  if (!night.clues.has('channel')) {
    speak(night, 'The dial needs the channel from the torn page.');
    return false;
  }
  if (night.heardConfession) {
    speak(night, 'I took down the captain’s words at 412 kHz.', 'Mara');
    return false;
  }
  night.heardConfession = true;
  recordClues(night, 'buoy');
  speak(night, 'He paid me to cut the buoy. He signed the order.', 'Captain');
  return {};
}

function restoreFresnelLens(night, item) {
  if (night.fixedPrism) {
    speak(night, 'It holds. The reef is lit from end to end.');
    return false;
  }
  if (item !== 'prism') {
    speak(night, 'An empty brass socket. Where is the prism?');
    return false;
  }
  night.fixedPrism = true;
  night.selected = null;
  witnessChoice(night, 'prism', 'prism');
  speak(night, 'I saw the light catch. The new prism holds.', 'Mara', 'Fixed Prism');
  return { gain: 48 };
}

function readStormShutter(night, item) {
  if (!night.clues.has('sos')) {
    recordClues(night, 'sos');
    speak(night, 'Three white flashes. Halcyon is on the reef.');
    if (item === 'flare') openDilemma(night, 'signal');
    return {};
  }
  if (item === 'flare' || night.inventory.has('flare') || night.turns >= 8 || night.dilemmas.signal) {
    return openDilemma(night, 'signal');
  }
  speak(night, 'One red flare would tell Halcyon to turn.');
  return false;
}

function actAtHotspot(night, target) {
  const item = night.selected;
  const accepted = {
    shutter: ['flare'], lens: ['prism'], 'captains-log': ['torn-log'], radio: [], 'chart-box': [],
    valve: ['wrench'], furnace: ['torn-log', 'wax-letter'], locker: ['oilcan'],
  };
  if (target !== 'mara' && item && !accepted[target]?.includes(item)) {
    speak(night, wrongEvidenceLine(night, target));
    return false;
  }
  switch (target) {
    case 'shutter': return readStormShutter(night, item);
    case 'lens': return restoreFresnelLens(night, item);
    case 'mara': return talkToMara(night);
    case 'captains-log': return crossCheckCaptainsLog(night, item);
    case 'radio': return tuneWireless(night);
    case 'chart-box': return unlockChartBox(night);
    case 'valve':
      if (item === 'wrench' || night.dilemmas.route) return openDilemma(night, 'route');
      speak(night, 'The valve collar is split. It needs a wrench.');
      return false;
    case 'furnace':
      if (item === 'wax-letter' || (!item && !night.inventory.has('torn-log') && night.inventory.has('wax-letter'))) {
        return openDilemma(night, 'seal');
      }
      if (night.inventory.has('torn-log')) return openDilemma(night, 'log');
      speak(night, 'The grate is warm. There’s no evidence to burn.');
      return false;
    case 'locker': return useRustedLocker(night, item);
    default: return false;
  }
}
