const OPENING_MINUTES = 180;
const DAWN_TURN = 12;
const MINUTES_PER_MOVE = 10;
const LAMP_PER_MOVE = 10;

function watchClock(night) {
  const minutes = OPENING_MINUTES + night.turns * MINUTES_PER_MOVE;
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

function advanceWatch(night, lampGain = 0) {
  night.turns = Math.min(DAWN_TURN, night.turns + 1);
  night.lamp = Math.max(0, Math.min(100, night.lamp - LAMP_PER_MOVE + lampGain));
  return night.turns === DAWN_TURN;
}

function beamIsDark(night) {
  return night.lamp === 0 && !night.verdict;
}
