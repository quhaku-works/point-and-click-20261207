const INVENTORY_ITEMS = {
  oilcan: { label: 'Oilcan', color: '#deaa63', use: 'Oil frees a salt-seized latch.' },
  'torn-log': { label: 'Torn Log', color: '#f1d29a', use: 'Match its torn edge to the captain’s log.', burn: 30 },
  wrench: { label: 'Copper Wrench', color: '#ed9b73', use: 'The wrench fits the split valve collar.' },
  flare: { label: 'Red Flare', color: '#fc7665', use: 'A red flare can answer the ship at the shutter.' },
  prism: { label: 'Brass Prism', color: '#ffe4a2', use: 'Its brass foot fits the vacant lens socket.' },
  'wax-letter': { label: 'Wax Letter', color: '#edb18b', use: 'Let Mara witness the harbor master’s seal.', burn: 30 },
};

function carriedItems(night) {
  return EVIDENCE_IDS.filter(id => night.inventory.has(id));
}

function selectEvidence(night, item) {
  night.selected = night.inventory.has(item) && night.selected !== item ? item : null;
}

function consumeEvidence(night, item) {
  night.inventory.delete(item);
  if (night.selected === item) night.selected = null;
}

function wrongEvidenceLine(night, target) {
  const obstacle = {
    shutter: 'The ship can only see a signal flare.',
    lens: 'The lens mount takes a brass prism.',
    'captains-log': 'Only the torn corner fits this page.',
    radio: 'The dial takes a frequency from the log.',
    'chart-box': 'The lock takes a reef bearing.',
    valve: 'The split collar needs a copper wrench.',
    furnace: 'The grate takes paper evidence for fuel.',
    locker: 'Oil can free the salt-seized latch.',
  };
  return obstacle[target] ?? INVENTORY_ITEMS[night.selected]?.use;
}
