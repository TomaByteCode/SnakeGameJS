"use strict";
// Online rooms. Browsers connect directly with PeerJS (WebRTC); the free PeerJS
// server only helps them find each other. The host's browser runs the game,
// sends the board to guests every step, and guests send back their turns.

const PEER_PREFIX = "snakegamejs-room-";
const PEERJS_URL = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
const MAX_PLAYERS = 4;

const Net = {
  peer: null,
  role: null, // "host", "guest" or null
  code: "",
  players: [], // { name, look, conn } – index 0 is the host
  hostConn: null,
  myIndex: 0,
  game: "classic", // what the host picked: "classic" or "arena" (guests)
};

function loadPeerJs() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, fail) => {
    const script = document.createElement("script");
    script.src = PEERJS_URL;
    script.onload = ok;
    script.onerror = () => fail(new Error("Couldn't load the online library. Check your internet."));
    document.head.append(script);
  });
}

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => letters[rand(letters.length)]).join("");
}

function netError(err) {
  if (err.type === "peer-unavailable") return "Room not found. Check the code.";
  if (err.type === "browser-incompatible") return "This browser can't play online.";
  if (["network", "server-error", "socket-error", "socket-closed"].includes(err.type)) return "Can't reach the online server. Try again in a bit.";
  return err.message || "Online error";
}

function setNetStatus(text) {
  $("#netStatus").textContent = text;
}

function netFail(message) {
  toast(message);
  leaveRoom();
  setNetStatus(message);
}

// Only accept a look made of known options and real colors.
function cleanLook(look = {}) {
  const color = (c, fallback) => (/^#[0-9a-f]{6}$/i.test(c) ? c : fallback);
  return {
    name: String(look.name || "Guest").slice(0, 16),
    body: color(look.body, "#38e1ff"),
    head: color(look.head, "#b9f3ff"),
    rainbow: !!look.rainbow,
    round: !!look.round,
    pattern: PATTERNS[look.pattern] ? look.pattern : "solid",
    eyes: EYES[look.eyes] ? look.eyes : "normal",
    hat: HATS[look.hat] ? look.hat : "none",
  };
}

// ---------- Host ----------

async function hostRoom() {
  setNetStatus("Creating room…");
  try {
    await loadPeerJs();
  } catch (e) {
    return netFail(e.message);
  }
  Net.role = "host";
  Net.code = makeRoomCode();
  Net.players = [{ name: myLook().name, look: myLook(), conn: null }];
  const peer = new Peer(PEER_PREFIX + Net.code);
  Net.peer = peer;
  renderLobby();
  peer.on("open", () => setNetStatus("Room ready! Share the code, then press Start."));
  peer.on("connection", (conn) => {
    conn.on("data", (msg) => onHostMessage(conn, msg));
    conn.on("close", () => dropGuest(conn));
    conn.on("error", () => dropGuest(conn));
  });
  peer.on("error", (err) => {
    if (err.type === "unavailable-id") {
      peer.destroy();
      Net.role = null;
      hostRoom(); // that code is taken, try another
    } else {
      netFail(netError(err));
    }
  });
}

function onHostMessage(conn, msg) {
  if (!msg || typeof msg !== "object") return;
  if (msg.t === "hello") {
    // Classic games can't be joined once started; Arena games can.
    const arena = data.last.onlineGame === "arena";
    const busy = !arena && S && S.kind === "online" && S.running && !S.demo;
    if (Net.players.length >= (arena ? ARENA_MAX_PLAYERS : MAX_PLAYERS) || busy) {
      conn.send({ t: "full" });
      setTimeout(() => conn.close(), 300);
      return;
    }
    const look = cleanLook(msg.look);
    Net.players.push({ name: look.name, look, conn });
    toast(`${look.name} joined!`);
    sfx.click();
    renderLobby();
    sendLobby();
    if (A && A.online) arenaGuestJoined(conn, look);
  } else if (onArenaHostMessage(conn, msg)) {
    // handled by the Arena
  } else if (msg.t === "dir" && S && S.kind === "online" && !S.remote) {
    applyNetDir(S.snakes.find((s) => s.ctrl === "net:" + conn.peer), msg.d);
  }
}

function sendLobby() {
  Net.players.forEach((p, i) => {
    if (p.conn?.open) p.conn.send({ t: "lobby", players: Net.players.map((q) => ({ look: q.look })), you: i, game: data.last.onlineGame });
  });
}

function dropGuest(conn) {
  const i = Net.players.findIndex((p) => p.conn === conn);
  if (i < 0) return;
  const [p] = Net.players.splice(i, 1);
  toast(`${p.name} left`);
  if (A && A.online) arenaGuestLeft(conn);
  if (S && S.kind === "online" && !S.remote && S.running) {
    const s = S.snakes.find((x) => x.ctrl === "net:" + conn.peer);
    if (s && s.alive) {
      killSnake(s, "left the game");
      checkEnd();
    }
  }
  renderLobby();
  sendLobby();
}

function netBroadcast(msg) {
  if (Net.role !== "host") return;
  for (const p of Net.players) if (p.conn?.open) p.conn.send(msg);
}

// Host presses Start or Play again.
function netStartGame() {
  if (Net.role !== "host") return toast("Create a room first");
  if (data.last.onlineGame === "arena") return netStartArena();
  if (Net.players.length < 2) return toast("Wait for a friend to join");
  const cfg = buildConfig(false, "online");
  const players = Net.players.map((p, i) => ({ ctrl: i === 0 ? "p1" : "net:" + p.conn.peer, look: i === 0 ? myLook() : p.look }));
  document.body.classList.add("playing");
  setupGame(cfg, false, players);
  netBroadcast({ t: "start", cfg, delay: delay(), players: Net.players.map((p) => ({ look: p.look })) });
  netBroadcastState();
}

function netBroadcastState() {
  if (Net.role !== "host") return;
  const now = performance.now();
  netBroadcast({
    t: "state",
    tick: S.tick,
    delay: delay(),
    running: S.running,
    foods: S.foods.map((f) => [f.x, f.y]),
    items: S.items.map((it) => [it.x, it.y, it.type, it.expires]),
    snakes: S.snakes.map((s) => ({
      b: s.body.map((p) => [p.x, p.y]),
      d: dirName(s.dir),
      a: s.alive,
      sc: s.score,
      ap: s.apples,
      c: s.combo,
      p: s.power,
      pl: s.power ? Math.max(0, s.powerUntil - now) : 0,
      r: s.deathReason,
    })),
  });
}

// ---------- Guest ----------

async function joinRoom(code) {
  code = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) return toast("Type the room code first");
  setNetStatus("Connecting…");
  try {
    await loadPeerJs();
  } catch (e) {
    return netFail(e.message);
  }
  Net.role = "guest";
  Net.code = code;
  const peer = new Peer();
  Net.peer = peer;
  renderLobby();
  peer.on("open", () => {
    const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
    Net.hostConn = conn;
    conn.on("open", () => {
      conn.send({ t: "hello", look: myLook() });
      setNetStatus("Joined! Waiting for the host to start…");
    });
    conn.on("data", onGuestMessage);
    conn.on("close", () => {
      if (Net.role === "guest") {
        toast("The host closed the room");
        leaveRoom();
      }
    });
  });
  peer.on("error", (err) => netFail(netError(err)));
}

function onGuestMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  if (onArenaGuestMessage(msg)) return;
  switch (msg.t) {
    case "lobby":
      Net.players = (msg.players || []).map((p) => ({ look: cleanLook(p.look), name: cleanLook(p.look).name }));
      Net.myIndex = Number(msg.you) || 0;
      Net.game = msg.game === "arena" ? "arena" : "classic";
      if (!isPlaying()) setNetStatus(`Joined! The host picked ${Net.game === "arena" ? "🌀 Arena" : "🟩 Classic"}. Waiting for them to start…`);
      renderLobby();
      break;
    case "full":
      netFail("That room is full or already playing.");
      break;
    case "start":
      startRemoteGame(msg);
      break;
    case "state":
      applyRemoteState(msg);
      break;
    case "over":
      if (S && S.remote) {
        S.running = false;
        S.over = true;
        const html = resultsHtml(Array.isArray(msg.rows) ? msg.rows : []) + '<br><span class="muted">Waiting for the host…</span>';
        showOverlay(String(msg.title || "Game over").slice(0, 40), html, [["☰ Leave room", () => toMenu()]]);
      }
      break;
    case "menu":
      if (A && A.remote) {
        arenaStop();
        document.body.classList.remove("playing");
        newGame(true);
        setNetStatus("The host is back in the menu. Waiting…");
      } else if (S && S.remote) {
        document.body.classList.remove("playing");
        newGame(true);
        setNetStatus("The host is back in the menu. Waiting…");
      }
      break;
  }
}

function startRemoteGame(msg) {
  const cfg = msg.cfg || {};
  const size = Math.min(40, Math.max(8, Number(cfg.size) || 20));
  const looks = (msg.players || []).map((p) => cleanLook(p.look));
  document.body.classList.add("playing");
  S = {
    kind: "online",
    diff: "normal",
    mapName: String(cfg.mapName || "classic"),
    mode: "normal",
    size,
    wrap: !!cfg.wrap,
    rocks: (Array.isArray(cfg.rocks) ? cfg.rocks : []).map(([x, y]) => ({ x: Number(x), y: Number(y) })),
    demo: false,
    remote: true,
    snakes: looks.map((look, i) => ({ ...makeSnake(i, size, "remote", look), body: [], prev: [] })),
    foods: [],
    items: [],
    tick: 0,
    running: true, paused: false, over: false, won: false,
    lastStep: performance.now(),
    me: Net.myIndex,
    netDelay: Number(msg.delay) || 75,
  };
  particles.length = 0;
  hideOverlay();
  updateUI();
}

function applyRemoteState(m) {
  if (!S || !S.remote || !Array.isArray(m.snakes)) return;
  const now = performance.now();
  const mine = me();
  const applesBefore = mine ? mine.apples : 0;
  const cells = (list) => (Array.isArray(list) ? list : []).map(([x, y]) => ({ x: Number(x), y: Number(y) }));
  m.snakes.forEach((d, i) => {
    const s = S.snakes[i];
    if (!s || !d) return;
    s.prev = s.body;
    s.body = cells(d.b);
    s.dir = DIRS[d.d] || s.dir;
    s.alive = !!d.a;
    s.score = Number(d.sc) || 0;
    s.apples = Number(d.ap) || 0;
    s.combo = Number(d.c) || 1;
    s.power = d.p === "slow" || d.p === "ghost" ? d.p : null;
    s.powerUntil = now + (Number(d.pl) || 0);
    s.deathReason = String(d.r || "").slice(0, 60);
  });
  S.foods = cells(m.foods);
  S.items = (Array.isArray(m.items) ? m.items : [])
    .filter((it) => ITEM_ICONS[it[2]])
    .map(([x, y, type, expires]) => ({ x: Number(x), y: Number(y), type, expires: Number(expires) }));
  S.tick = Number(m.tick) || 0;
  S.netDelay = Number(m.delay) || 75;
  S.lastStep = now;
  S.running = !!m.running;
  if (mine && mine.apples > applesBefore) {
    earn(mine.apples - applesBefore);
    sfx.apple();
    buzz(15);
  }
  if (mine && mine.alive && mine.body.length) emitTrail(mine.body[mine.body.length - 1]);
  updateUI();
}

function netSendDir(name) {
  if (Net.hostConn?.open && DIRS[name]) Net.hostConn.send({ t: "dir", d: name });
}

// ---------- Both ----------

function leaveRoom() {
  const wasPlayingRemote = (S && S.remote) || (A && A.remote);
  if (A && A.online) {
    // Hosting an Arena and closing the room: friends' snakes leave too.
    for (const s of A.snakes) if (s.alive && s.ctrl.startsWith("net:")) killArena(s, null, "left the game");
    A.online = false;
  }
  const peer = Net.peer;
  Object.assign(Net, { peer: null, role: null, code: "", players: [], hostConn: null, myIndex: 0 });
  try {
    peer?.destroy();
  } catch {
    // already closed
  }
  setNetStatus("");
  renderLobby();
  if (wasPlayingRemote) {
    arenaStop();
    document.body.classList.remove("playing");
    newGame(true);
  }
}

function inviteLink() {
  return `${location.origin}${location.pathname}?room=${Net.code}`;
}

function renderLobby() {
  const inRoom = !!Net.role;
  $("#netIdle").hidden = inRoom;
  $("#netRoom").hidden = !inRoom;
  $("#roomCode").textContent = Net.code || "…";
  $("#copyBtn").hidden = Net.role !== "host";
  $("#onlineGameSeg").hidden = Net.role === "guest";
  const list = $("#lobbyList");
  list.replaceChildren();
  Net.players.forEach((p, i) => {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = p.look.rainbow ? "linear-gradient(90deg,#f55,#ff5,#5f5,#5ff,#a5f)" : p.look.body;
    const you = (Net.role === "host" && i === 0) || (Net.role === "guest" && i === Net.myIndex);
    li.append(dot, `${p.look.name}${i === 0 ? " (host)" : ""}${you ? " – you" : ""}`);
    list.append(li);
  });
  updatePlayButton();
}
