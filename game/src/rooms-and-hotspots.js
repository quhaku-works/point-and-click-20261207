const LIGHTHOUSE_ROOMS = {
  lantern: {
    name: 'Lantern Room', accent: '#ffdc88', start: 357, mara: 1060,
    hotspots: [
      { id: 'shutter', label: 'Storm Shutter', at: [69, 277], pin: [219, 198], foot: 285, verb: 'Scan the storm' },
      { id: 'lens', label: 'Fresnel Lens', at: [520, 348], pin: [641, 247], foot: 535, verb: 'Inspect the lens' },
      { id: 'mara', label: 'Mara', at: [981, 322], pin: [1078, 231], foot: 960, verb: 'Talk to Mara' },
    ],
  },
  desk: {
    name: 'Watch Desk', accent: '#a8fbeb', start: 308, mara: 970,
    hotspots: [
      { id: 'captains-log', label: 'Captain’s Log', at: [63, 322], pin: [252, 279], foot: 291, verb: 'Read the log' },
      { id: 'radio', label: 'Wireless Radio', at: [510, 306], pin: [635, 204], foot: 540, verb: 'Tune the radio' },
      { id: 'chart-box', label: 'Chart Box', at: [987, 353], pin: [1058, 300], foot: 941, verb: 'Try the chart box' },
    ],
  },
  cellar: {
    name: 'Oil Cellar', accent: '#ffd1a2', start: 371, mara: 1104,
    hotspots: [
      { id: 'valve', label: 'Kerosene Valve', at: [49, 319], pin: [280, 240], foot: 296, verb: 'Inspect the valve' },
      { id: 'furnace', label: 'Furnace Grate', at: [503, 350], pin: [629, 292], foot: 522, verb: 'Weigh the evidence' },
      { id: 'locker', label: 'Rusted Locker', at: [949, 294], pin: [921, 212], foot: 881, verb: 'Test the latch' },
    ],
  },
};

const DAWN_HOTSPOT_LAYOUT = [[29, 220], [279, 325], [551, 355]];

function roomHotspots(night) {
  return LIGHTHOUSE_ROOMS[night.room].hotspots;
}

function exitRoom(room, direction) {
  const index = ROOM_ORDER.indexOf(room);
  return ROOM_ORDER[(index + direction + ROOM_ORDER.length) % ROOM_ORDER.length];
}

function hotspotPrompt(night, hotspot) {
  const item = INVENTORY_ITEMS[night.selected];
  if (hotspot.id === 'furnace' && item?.burn) {
    return `Burn ${item.label} (+30% lamp) or keep clue`;
  }
  if (item) return `Use ${item.label} → ${hotspot.label}`;
  if (hotspot.id === 'chart-box' && night.clues.has('bearing')) return 'Open with REEF-4';
  if (hotspot.id === 'radio' && night.clues.has('channel')) return 'Tune 412 kHz';
  return hotspot.verb;
}
