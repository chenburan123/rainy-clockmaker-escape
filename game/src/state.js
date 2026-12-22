// Puzzle state for The Rainy Clockmaker: three locks, one chain of clues.
// Lock 1: a brass key hidden in plain sight behind the pendulum opens the desk drawer.
// Lock 2: the magnifier inside reads the pocket-watch engraving that sets the safe dials.
// Lock 3: the clockwork heart from the safe wakes the door, whose keypad wants
//         the circled calendar day followed by the minute the wall clock stopped.

const SAFE_CODE = [7, 3, 9];
const DOOR_CODE = "141147"; // December 14, then 11:47
// Inline SVG icons, so the inventory looks the same on every machine
// (no dependence on a colour-emoji font being installed).
const ITEMS = {
  brassKey: {
    name: "Brass key",
    icon: '<svg viewBox="0 0 48 48"><circle cx="16" cy="16" r="9" fill="none" stroke="#ffd76a" stroke-width="5"/><path d="M22 22 L40 40 M33 33 l7-2 M37 37 l6-2" stroke="#ffd76a" stroke-width="5" stroke-linecap="round"/></svg>',
  },
  magnifier: {
    name: "Magnifier",
    icon: '<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="13" fill="#bfe0ea" fill-opacity=".45" stroke="#ffd76a" stroke-width="5"/><path d="M30 30 L42 42" stroke="#c99a4a" stroke-width="7" stroke-linecap="round"/></svg>',
  },
  heart: {
    name: "Clockwork heart",
    icon: '<svg viewBox="0 0 48 48"><path d="M24 42 C8 30 6 18 14 12 C20 8 24 13 24 17 C24 13 28 8 34 12 C42 18 40 30 24 42Z" fill="#c0392b" stroke="#ffd76a" stroke-width="3"/><circle cx="24" cy="24" r="6" fill="none" stroke="#ffd76a" stroke-width="3"/></svg>',
  },
};

function createState() {
  return {
    startedAt: Date.now(),
    moves: 0,
    failures: 0,
    inventory: [],
    keyTaken: false,
    drawerOpen: false,
    safeOpen: false,
    heartSeated: false,
    escaped: false,
    dials: [0, 0, 0],
    keypad: "",
    soundOn: true,
  };
}

function locksOpened(state) {
  return [state.drawerOpen, state.safeOpen, state.escaped].filter(Boolean).length;
}

function has(state, item) {
  return state.inventory.includes(item);
}

function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

function objectiveFor(state) {
  if (state.escaped) return "You are out. The rain applauds, politely.";
  if (!state.keyTaken) return "Three locks between you and the street. Look closely — something glints.";
  if (!state.drawerOpen) return "A brass key, hidden in plain sight. What does it fit?";
  if (!state.safeOpen) return "The magnifier can read what your eyes cannot. The safe has three dials.";
  if (!state.heartSeated) return "A clockwork heart. The door has a heart-shaped socket.";
  return "The door is listening. A circled day, then the minute time stopped.";
}

function hintFor(state) {
  if (!state.keyTaken) return "Hint: the pendulum has stopped, but something gold hangs behind it. Click the wall clock.";
  if (!state.drawerOpen) return "Hint: small brass keys open small brass locks. Try the desk drawer.";
  if (!has(state, "magnifier")) return "Hint: the open drawer holds more than dust.";
  if (!state.safeOpen) return "Hint: read the inside of the pocket watch with the magnifier, then set the safe's three dials.";
  if (!state.heartSeated) return "Hint: carry the clockwork heart to the door and click it.";
  return "Hint: the calendar circles one December day; the wall clock stopped at a minute you can read. Day first, then the time.";
}

// Each action returns { ok, message } and mutates only the state it is given,
// so the whole escape can be replayed headlessly in tests.
function inspectClock(state) {
  state.moves += 1;
  if (state.keyTaken) {
    return { ok: true, message: "The clock stopped at 11:47. Whatever happened, happened then." };
  }
  state.keyTaken = true;
  give(state, "brassKey");
  return { ok: true, message: "Behind the still pendulum hangs a brass key — hidden in plain sight. You take it." };
}

function openDrawer(state) {
  state.moves += 1;
  if (state.drawerOpen) return { ok: true, message: "The drawer is open. Sawdust, screws, and the smell of cedar." };
  if (!has(state, "brassKey")) {
    state.failures += 1;
    return { ok: false, message: "Locked. The keyhole is small, brass, and smug about it." };
  }
  state.drawerOpen = true;
  give(state, "magnifier");
  return { ok: true, message: "Click. Inside the drawer: a magnifier, polished like it was used every day." };
}

function readWatch(state) {
  state.moves += 1;
  if (has(state, "magnifier")) {
    return { ok: true, readable: true, message: "Under the magnifier, the engraving inside the lid is clear: 7 · 3 · 9." };
  }
  return { ok: true, readable: false, message: "Tiny numbers are engraved inside the lid — too small to read with bare eyes." };
}

function turnDial(state, index, step) {
  state.dials[index] = (state.dials[index] + step + 10) % 10;
  return state.dials[index];
}

function trySafe(state) {
  state.moves += 1;
  if (state.safeOpen) return { ok: true, message: "The safe stands open, its secret already in your hands." };
  const matches = state.dials.every((digit, i) => digit === SAFE_CODE[i]);
  if (!matches) {
    state.failures += 1;
    return { ok: false, message: "The dials turn, the handle refuses. Somewhere, a gear sighs." };
  }
  state.safeOpen = true;
  give(state, "heart");
  return { ok: true, message: "7 · 3 · 9 — the safe exhales. Inside beats a clockwork heart, warm as a held hand." };
}

function touchDoor(state) {
  state.moves += 1;
  if (!state.heartSeated && has(state, "heart")) {
    state.heartSeated = true;
    return { ok: true, message: "The heart fits the socket above the keypad. The door begins, very quietly, to tick." };
  }
  if (!state.heartSeated) {
    return { ok: false, message: "A heart-shaped socket sits above the keypad. The keypad itself is dark and dead." };
  }
  return { ok: true, message: "The door ticks, waiting for its number: a day, then a minute." };
}

function pressKey(state, key) {
  if (key === "clear") state.keypad = "";
  else if (/^[0-9]$/.test(key) && state.keypad.length < 6) state.keypad += key;
  return state.keypad;
}

function tryDoor(state) {
  state.moves += 1;
  if (!state.heartSeated) {
    state.failures += 1;
    return { ok: false, message: "Nothing happens. Without a heart, the keypad cannot hear you." };
  }
  if (state.keypad !== DOOR_CODE) {
    state.failures += 1;
    state.keypad = "";
    return { ok: false, message: "A soft, disappointed buzz. The calendar and the stopped clock know the number." };
  }
  state.escaped = true;
  return { ok: true, message: "14, then 11:47. The lock turns like a page. Morning, and wet pavement, and freedom." };
}

function escapeSummary(state) {
  const seconds = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const time = minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
  return `You escaped in ${time}, with ${state.moves} moves and ${state.failures} wrong turns. ` +
    "The clockmaker's cat watched the whole thing and said nothing.";
}
