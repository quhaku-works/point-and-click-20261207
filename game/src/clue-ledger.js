/* CONTENT MAP
 * Burn evidence to fuel the lighthouse or preserve it for Dawn's Inquiry. Mara remembers the choice.
 * 3 rooms / 9 hotspots / 6 clues / 4 dilemmas / 6 memories / 12 turns / 4 endings
 * Cover shows both choices for the Torn Log at the furnace.
 * Explore shows Halcyon at the reef during the Lantern Room's peak storm.
 * Dialogue shows Mara's recollection and the open Watch Desk clue ledger.
 * Result shows the Dawn Inquiry verdict and evidence burn tally.
 */
const CLUE_LEDGER = {
  latch: { label: 'Salt-Seized Latch', note: 'Salt welded the locker shut. Oil will lift it.' },
  bearing: { label: 'Bearing REEF-4', note: 'The torn page completes the chart box bearing.' },
  channel: { label: 'Channel 412 kHz', note: 'This is Halcyon’s private wireless frequency.' },
  buoy: { label: 'Cut Buoy Proof', note: 'The captain names the harbor master on the air.' },
  sos: { label: 'Halcyon SOS', note: 'Three white flashes. Halcyon is running out of sea.' },
  seal: { label: 'Harbor Master Seal', note: 'His wax seal ties the order to the cut buoy.' },
};

function recordClues(night, ...ids) {
  for (const id of ids) {
    if (night.clues.has(id)) continue;
    night.clues.add(id);
    night.landing ??= [];
    night.landing.push({ count: night.clues.size, label: CLUE_LEDGER[id].label });
  }
}

function progressCounts(night) {
  return {
    clues: night.clues.size,
    dilemmas: DILEMMA_IDS.filter(id => night.dilemmas[id]).length,
    memories: MEMORY_IDS.filter(id => night.memories[id]).length,
    visited: night.visited.size,
  };
}
