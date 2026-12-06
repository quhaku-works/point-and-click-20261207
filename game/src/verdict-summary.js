const DAWN_ENDINGS = {
  rescue: { label: 'Ship Saved & Truth Proven', line: 'The beam held, Silas—and the Harbor Master fell.' },
  coverup: { label: 'Ship Saved, Cover-Up', line: 'They saved the ship. The harbor master walked.' },
  truth: { label: 'Truth at a Cost', line: 'I told them everything. Halcyon never answered.' },
  dark: { label: 'Darkness at Dawn', line: 'I won’t swear to a light the ship never saw.' },
};

function dawnInquiry(night) {
  if (night.verdict) return;
  const rescued = night.firedFlare && (night.fixedPrism || night.lamp > 0);
  const preservedLog = night.inventory.has('torn-log') && night.clues.has('bearing');
  const proven = (night.heardConfession && (preservedLog || night.entrustedSeal)) || (preservedLog && night.entrustedSeal);
  const ending = rescued ? (proven ? 'rescue' : 'coverup') : (proven ? 'truth' : 'dark');
  const trust = proven && night.memories.signal !== 'held';
  witnessChoice(night, 'dawn', trust ? 'trust' : 'dissent');
  night.verdict = { ending, trust };
  night.room = 'lantern';
  night.choice = null;
  night.selected = null;
  speak(night, DAWN_ENDINGS[ending].line, 'Mara', trust ? 'Dawn Trust' : 'Dawn Dissent');
}

function inquiryTally(night) {
  const counts = progressCounts(night);
  return [
    ['Clues proven', `${counts.clues}/6`],
    ['Dilemmas faced', `${counts.dilemmas}/4`],
    ['Mara memories', `${counts.memories}/6`, night.verdict.trust ? 'Trusted' : 'Dissent'],
    ['Lamp at dawn', `${night.lamp}%`],
    ['Evidence burned', `${night.burned.size}`],
    ['Rooms cleared', `${counts.visited}/3`],
  ];
}
