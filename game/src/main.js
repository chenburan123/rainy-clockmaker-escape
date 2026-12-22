// Wiring for The Rainy Clockmaker: hotspots, close-up panels, inventory.
// All puzzle rules live in state.js; this file only shows and asks.

// Classic scripts, loaded in order by index.html (state, audio, then this
// file), so the game also runs straight from file:// with no server.

const $ = (selector) => document.querySelector(selector);
let state = createState();
let toastTimer = null;
let hintArmedAt = Date.now() + 40000; // a hint only once the room has stalled

function toast(message, holdMs = 4200) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), holdMs);
}

function render() {
  $("#objective").textContent = objectiveFor(state);
  $("#lockProgress").textContent = `Locks opened ${locksOpened(state)} / 3`;
  const slots = ["brassKey", "magnifier", "heart"].map((item) => {
    const held = state.inventory.includes(item);
    const spent = (item === "brassKey" && state.drawerOpen) || (item === "heart" && state.heartSeated);
    return `<div class="slot ${held ? "filled" : ""}" title="${held ? ITEMS[item].name : "Empty slot"}">
      ${held ? `<span class="icon">${ITEMS[item].icon}</span><span class="name">${ITEMS[item].name}${spent ? " ✓" : ""}</span>` : ""}
    </div>`;
  });
  $("#inventory").innerHTML = slots.join("");
  $("#hiddenKey").classList.toggle("hidden", state.keyTaken);
  $("#drawerFront").classList.toggle("hidden", state.drawerOpen);
  $("#drawerOpen").classList.toggle("hidden", !state.drawerOpen);
  $("#safeDoor").classList.toggle("hidden", state.safeOpen);
  $("#safeOpen").classList.toggle("hidden", !state.safeOpen);
  $("#doorLeaf").classList.toggle("hidden", state.escaped);
  $("#doorOpen").classList.toggle("hidden", !state.escaped);
  document.querySelector('[data-hotspot="drawer"]').classList.toggle("solved", state.drawerOpen);
  document.querySelector('[data-hotspot="safe"]').classList.toggle("solved", state.safeOpen);
}

function openPanel(title, bodyHtml) {
  $("#panelTitle").textContent = title;
  $("#panelBody").innerHTML = bodyHtml;
  $("#panel").classList.remove("hidden");
  $("#panelClose").focus();
}

function closePanel() {
  $("#panel").classList.add("hidden");
}

function shakePanel() {
  const panel = $("#panel");
  panel.classList.remove("shake");
  void panel.offsetWidth;
  panel.classList.add("shake");
}

function watchPanel() {
  const result = readWatch(state);
  openPanel("The pocket watch", `
    <div class="panelArt"><svg viewBox="0 0 120 120" role="img" aria-label="Pocket watch">
      <rect x="52" y="4" width="16" height="14" rx="4" fill="#c99a4a"/>
      <circle cx="60" cy="68" r="46" fill="#f8eed2" stroke="#c99a4a" stroke-width="9"/>
      <circle cx="60" cy="68" r="36" fill="none" stroke="#b08a4a" stroke-width="2"/>
      <path d="M60 68 L60 42 M60 68 L80 78" stroke="#43301c" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="68" r="6" fill="#8a5a2e"/>
    </svg></div>
    <p>It still ticks, smug as a cat. Inside the lid, someone engraved three numbers
       with a very fine hand${result.readable ? ", and your magnifier makes them plain:" : ":"}</p>
    <div class="engraving ${result.readable ? "" : "blurred"}">7 · 3 · 9</div>
    <p>${result.readable ? "Three numbers. Three dials on the iron safe." : "Too small to read bare-eyed. You need a lens."}</p>`);
  sounds.click();
  render();
}

function safePanel() {
  if (state.safeOpen) {
    toast("The safe stands open. The clockwork heart is already yours.");
    return;
  }
  openPanel("The iron safe — lock 2", `
    <p>Three brass dials. Turn each one to the number the room has shown you,
       then pull the handle.</p>
    <div class="dials">${state.dials.map((digit, i) => `
      <div class="dial">
        <button type="button" data-dial="${i}" data-step="1" aria-label="Dial ${i + 1} up">▲</button>
        <div class="digit" id="digit-${i}">${digit}</div>
        <button type="button" data-dial="${i}" data-step="-1" aria-label="Dial ${i + 1} down">▼</button>
      </div>`).join("")}
    </div>
    <button type="button" class="panelAction" id="safeHandle">Pull the handle</button>`);
  document.querySelectorAll("[data-dial]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.dial);
      $(`#digit-${index}`).textContent = turnDial(state, index, Number(button.dataset.step));
      sounds.dial();
    });
  });
  $("#safeHandle").addEventListener("click", () => {
    const result = trySafe(state);
    if (result.ok) {
      sounds.unlock();
      setTimeout(() => sounds.heartbeat(), 350);
      closePanel();
      toast(result.message, 5600);
    } else {
      sounds.denied();
      shakePanel();
      toast(result.message);
    }
    render();
  });
}

function doorPanel() {
  const greeting = touchDoor(state);
  if (!state.heartSeated) {
    sounds.denied();
    toast(greeting.message, 5200);
    render();
    return;
  }
  sounds.heartbeat();
  openPanel("The door keypad — lock 3", `
    <p>${greeting.message}</p>
    <p>Six digits: the circled December day, then the minute the wall clock stopped.</p>
    <div class="keypadDisplay" id="keypadDisplay">${state.keypad.padEnd(6, "·")}</div>
    <div class="keypad">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}">${n}</button>`).join("")}
      <button type="button" class="wide" data-key="clear">Clear</button>
      <button type="button" data-key="0">0</button>
      <button type="button" class="wide" data-key="enter">Enter</button>
    </div>`);
  const refresh = () => { $("#keypadDisplay").textContent = state.keypad.padEnd(6, "·"); };
  document.querySelectorAll("[data-key]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.key;
      if (key !== "enter") {
        pressKey(state, key);
        sounds.key();
        refresh();
        return;
      }
      const result = tryDoor(state);
      if (result.ok) {
        sounds.escape();
        closePanel();
        toast(result.message, 6000);
        setTimeout(showEnding, 1400);
      } else {
        sounds.denied();
        shakePanel();
        toast(result.message, 5200);
        refresh();
      }
      render();
    });
  });
  render();
}

function showEnding() {
  $("#endingText").textContent = escapeSummary(state);
  $("#ending").classList.remove("hidden");
  $("#againBtn").focus();
}

function restart() {
  state = createState();
  hintArmedAt = Date.now() + 40000;
  closePanel();
  $("#ending").classList.add("hidden");
  toast("Rain again. The clock is stopped, the cat is asleep, and you are locked in.");
  render();
}

const hotspotActions = {
  window() {
    sounds.thunder();
    toast("Rain stitches the street to the sky. The window is painted shut — the way out is a lock, not a leap.");
  },
  clock() {
    const pendulum = $("#pendulum");
    pendulum.classList.remove("nudge");
    void pendulum.getBoundingClientRect();
    pendulum.classList.add("nudge");
    const result = inspectClock(state);
    if (state.keyTaken && state.inventory.length === 1) sounds.pickup();
    else sounds.click();
    toast(result.message, 5200);
  },
  calendar() {
    sounds.click();
    toast("December. One day is circled in red, twice, like a promise: the 14th.");
  },
  watch: watchPanel,
  drawer() {
    const result = openDrawer(state);
    if (result.ok && state.drawerOpen) sounds.unlock();
    else sounds.denied();
    toast(result.message, 5200);
  },
  safe: safePanel,
  door: doorPanel,
};

document.querySelectorAll("[data-hotspot]").forEach((button) => {
  button.addEventListener("click", () => {
    startRain();
    hotspotActions[button.dataset.hotspot]();
    render();
  });
});

$("#panelClose").addEventListener("click", closePanel);
$("#restartBtn").addEventListener("click", restart);
$("#againBtn").addEventListener("click", restart);
$("#hintBtn").addEventListener("click", () => {
  startRain();
  if (Date.now() < hintArmedAt && state.failures < 2) {
    toast("The room believes in you a little longer. Poke the furniture first — a hint is coming.");
    return;
  }
  sounds.click();
  toast(hintFor(state), 6500);
});
$("#soundBtn").addEventListener("click", (event) => {
  state.soundOn = !state.soundOn;
  setSoundEnabled(state.soundOn);
  event.currentTarget.textContent = state.soundOn ? "Sound on" : "Sound off";
  event.currentTarget.setAttribute("aria-pressed", String(state.soundOn));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePanel();
  const panelOpen = !$("#panel").classList.contains("hidden");
  if (panelOpen && /^[0-9]$/.test(event.key)) {
    const button = document.querySelector(`[data-key="${event.key}"]`);
    if (button) button.click();
  }
  if (panelOpen && event.key === "Enter") {
    const enter = document.querySelector('[data-key="enter"]');
    if (enter) enter.click();
  }
});

render();
toast("Locked in the clockmaker's shop. Rain outside, three locks inside — and something glinting.", 6000);
