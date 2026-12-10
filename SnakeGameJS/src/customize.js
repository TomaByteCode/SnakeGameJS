"use strict";
// The Customize tab. Inputs with data-set="key" save to data.custom[key].

function fillSelect(el, options) {
  el.replaceChildren(...Object.entries(options).map(([value, label]) => new Option(label, value)));
}

function setupCustomize() {
  fillSelect($("#difficulty"), SPEED_NAMES);
  fillSelect($("#map"), Object.fromEntries(Object.entries(MAPS).map(([k, m]) => [k, `${m.name} · ${m.size}×${m.size}`])));
  fillSelect($("#mode"), MODES);
  if (SPEEDS[data.last.diff]) $("#difficulty").value = data.last.diff;
  if (MAPS[data.last.map]) $("#map").value = data.last.map;
  if (MODES[data.last.mode]) $("#mode").value = data.last.mode;

  const lists = { pattern: PATTERNS, eyes: EYES, hat: HATS, food: FOODS, trail: TRAILS, grid: GRIDS, control: CONTROLS, padSize: PAD_SIZES };
  $$("select[data-set]").forEach((el) => fillSelect(el, lists[el.dataset.set]));

  $("#accents").replaceChildren(...ACCENTS.map((color) => {
    const b = document.createElement("button");
    b.dataset.v = color;
    b.style.background = color;
    b.setAttribute("aria-label", "Accent " + color);
    return b;
  }));

  $$("[data-set]").forEach((el) => {
    el.addEventListener("input", () => {
      const key = el.dataset.set;
      data.custom[key] = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
      if ((key === "body" || key === "head") && data.skin !== "custom") data.skin = "custom";
      persist();
      applyCustom();
      if (key === "body" || key === "head") refreshAll();
    });
  });

  $$("[data-seg]").forEach((seg) => {
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-v]");
      if (!b) return;
      data.custom[seg.dataset.seg] = b.dataset.v;
      persist();
      applyCustom();
    });
  });

  setupPlayers();

  $("#skinSel").addEventListener("input", (e) => { data.skin = e.target.value; persist(); refreshAll(); });
  $("#themeSel").addEventListener("input", (e) => { data.theme = e.target.value; persist(); refreshAll(); });
  $("#resetCustom").addEventListener("click", () => {
    data.custom = { ...DEFAULT_CUSTOM };
    persist();
    applyCustom();
    refreshAll();
    toast("Customization reset");
  });
}

// Owned skins and themes for the dropdowns.
function renderOwned() {
  const fill = (el, list, owned, selected) => {
    el.replaceChildren(...list.filter((x) => owned.includes(x.id)).map((x) => new Option(x.name, x.id)));
    el.value = selected;
  };
  fill($("#skinSel"), SKINS, data.skins, data.skin);
  fill($("#themeSel"), THEMES, data.themes, data.theme);
}

function syncInputs() {
  $$("[data-set]").forEach((el) => {
    const v = data.custom[el.dataset.set];
    if (el.type === "checkbox") el.checked = v;
    else if (document.activeElement !== el) el.value = v;
  });
  $$("[data-seg]").forEach((seg) => {
    seg.querySelectorAll("button[data-v]").forEach((b) => b.classList.toggle("on", String(data.custom[seg.dataset.seg]) === b.dataset.v));
  });
  $("#pitchVal").textContent = data.custom.pitch + "°";
  $("#yawVal").textContent = data.custom.yaw + "°";
}

function applyCustom() {
  const c = data.custom;
  const root = document.documentElement;
  root.style.setProperty("--accent", c.accent);
  root.style.setProperty("--pad", { s: "3rem", m: "3.8rem", l: "4.8rem" }[c.padSize] || "3.8rem");
  const touch = matchMedia("(pointer: coarse)").matches;
  document.body.classList.toggle("v3d", c.view === "3d");
  document.body.classList.toggle("pad-on", touch && c.control === "dpad");
  document.body.classList.toggle("tap-on", c.control === "tap");
  $("#viewBtn").textContent = c.view === "3d" ? "2D" : "3D";
  $("#muteBtn").textContent = data.muted ? "🔇" : "🔊";
  syncInputs();
}

// Players: Solo, 2P on one device, Bots, or Online.
function setupPlayers() {
  $("#botCount").value = String(data.last.bots);
  $("#botCount").addEventListener("input", (e) => {
    data.last.bots = Number(e.target.value);
    persist();
  });
  $("#playersSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b) return;
    data.last.players = b.dataset.v;
    if (b.dataset.v !== "online" && Net.role) leaveRoom();
    persist();
    applyPlayers();
    syncMenuDemo();
  });
  // Online game type: Classic (grid) or Arena. Only the host picks.
  $("#onlineGameSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b || Net.role === "guest") return;
    data.last.onlineGame = b.dataset.v;
    persist();
    applyPlayers();
    sendLobby();
  });
  $("#hostBtn").addEventListener("click", () => hostRoom());
  $("#joinBtn").addEventListener("click", () => joinRoom($("#joinCode").value));
  $("#joinCode").addEventListener("keydown", (e) => { if (e.key === "Enter") joinRoom(e.target.value); });
  $("#leaveBtn").addEventListener("click", () => leaveRoom());
  $("#copyBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(inviteLink());
      toast("Invite link copied!");
    } catch {
      toast("Code: " + Net.code);
    }
  });
  // Opening an invite link (?room=CODE) fills in the code.
  const room = new URLSearchParams(location.search).get("room");
  if (room) {
    data.last.players = "online";
    $("#joinCode").value = room.toUpperCase().slice(0, 5);
    toast("Press Join to enter your friend's room");
  }
  applyPlayers();
}

function applyPlayers() {
  document.body.dataset.players = data.last.players;
  document.body.dataset.onlineGame = data.last.onlineGame;
  $$("#playersSeg button").forEach((b) => b.classList.toggle("on", b.dataset.v === data.last.players));
  $$("#onlineGameSeg button").forEach((b) => b.classList.toggle("on", b.dataset.v === data.last.onlineGame));
  renderLobby();
}

function updatePlayButton() {
  const b = $("#startBtn");
  b.disabled = false;
  if (data.last.players === "arena") {
    b.textContent = "▶ Enter the Arena";
  } else if (data.last.players !== "online") {
    b.textContent = "▶ Play";
  } else if (Net.role === "host" && data.last.onlineGame === "arena") {
    // Arena rooms work alone too (bots fill the world) and friends can drop in later.
    b.textContent = `▶ Start Arena (${Net.players.length} player${Net.players.length > 1 ? "s" : ""})`;
  } else if (Net.role === "host") {
    b.disabled = Net.players.length < 2;
    b.textContent = Net.players.length < 2 ? "Waiting for friends…" : `▶ Start (${Net.players.length} players)`;
  } else if (Net.role === "guest") {
    b.disabled = true;
    b.textContent = "Waiting for the host…";
  } else {
    b.disabled = true;
    b.textContent = "Create or join a room";
  }
}
