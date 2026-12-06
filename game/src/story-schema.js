const STORY_TITLE = 'LAST BEAM';
const STORY_SUBTITLE = 'Use evidence to solve the reef mystery or burn it to keep the lamp alive—Apprentice Mara remembers every choice at Dawn’s Inquiry.';
const ROOM_ORDER = ['lantern', 'desk', 'cellar'];
const EVIDENCE_IDS = ['oilcan', 'torn-log', 'wrench', 'flare', 'prism', 'wax-letter'];
const DILEMMA_IDS = ['log', 'route', 'signal', 'seal'];
const MEMORY_IDS = ['log', 'route', 'signal', 'prism', 'seal', 'dawn'];

function startNight() {
  return {
    room: 'lantern', visited: new Set(['lantern']), turns: 0, lamp: 100,
    inventory: new Set(['oilcan', 'torn-log']), selected: null,
    clues: new Set(), dilemmas: {}, memories: {}, burned: new Set(),
    openedLocker: false, openedChart: false, fixedPrism: false, entrustedSeal: false,
    firedFlare: false, radioRoute: false, heardConfession: false,
    focus: 0, choice: null, panel: false, maraTalks: 0, muted: false,
    line: { speaker: 'Mara', body: 'Halcyon is out there. Find what stopped the beam.' },
    landing: null, verdict: null,
  };
}
