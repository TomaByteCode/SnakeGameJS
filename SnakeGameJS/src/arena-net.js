"use strict";
// Online Arena, played in the same rooms as the classic Online mode.
//
// The host's browser runs the whole arena: every snake, bot, food dot and crash.
// About 20 times a second it sends a small update to everyone: where each
// snake's head is, where it's going and how long it is, plus which dots
// appeared or got eaten. Guests rebuild the bodies from the head positions and
// smooth the movement between updates. Guests only send back where they aim
// and whether they're boosting.
//
// Arena rooms are drop-in: friends can join while the game is running, and
// when you die you respawn instead of ending the game for everyone.

const ARENA_NET_RATE = 0.05; // seconds between updates from the host
const ARENA_MAX_PLAYERS = 8;
const round1 = (v) => Math.round(v * 10) / 10;
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

// ---------- Host ----------

function netStartArena() {
  const guests = Net.players
    .slice(1)
    .filter((p) => p.conn?.open)
    .map((p) => ({ ctrl: "net:" + p.conn.peer, look: p.look }));
  document.body.classList.add("playing");
  arenaStart(false, guests);
  for (const p of Net.players.slice(1)) sendArenaStart(p.conn);
}

// A friend joined while the Arena is running: give them a snake and the world.
function arenaGuestJoined(conn, look) {
  spawnArenaSnake("net:" + conn.peer, look);
  sendArenaStart(conn);
}

function arenaGuestLeft(conn) {
  const s = A.snakes.find((x) => x.ctrl === "net:" + conn.peer && x.alive);
  if (s) killArena(s, null, "left the game");
}

const pelletData = (p) => [p.id, Math.round(p.x), Math.round(p.y), round1(p.v), p.c.map(Math.round)];

function snakeData(s) {
  return {
    id: s.id,
    look: s.look,
    pts: s.pts.map((p) => [Math.round(p.x), Math.round(p.y)]),
    an: round1(s.angle),
    len: round1(s.len),
    k: s.kills,
    h: s.ctrl === "bot" ? 0 : 1, // a real player, not a bot
  };
}

// The whole world, sent once when a guest starts or joins.
function sendArenaStart(conn) {
  if (!conn?.open || !A) return;
  const mine = A.snakes.find((s) => s.ctrl === "net:" + conn.peer && s.alive);
  conn.send({
    t: "astart",
    you: mine ? mine.id : 0,
    pellets: A.pellets.map(pelletData),
    snakes: A.snakes.filter((s) => s.alive).map(snakeData),
  });
}

// Called every frame on the host. Sends what changed since last time.
function arenaNetTick(dt) {
  A.sendT += dt;
  if (A.sendT < ARENA_NET_RATE) return;
  A.sendT = 0;
  netBroadcast({
    t: "as",
    // [id, headX, headY, angle, length, boosting, takedowns]
    s: A.snakes.filter((s) => s.alive).map((s) => [s.id, Math.round(s.pts[0].x), Math.round(s.pts[0].y), Math.round(s.angle * 100) / 100, round1(s.len), s.boosting ? 1 : 0, s.kills]),
    n: A.newSnakes.filter((s) => s.alive).map(snakeData),
    pa: A.pAdd.filter((p) => !p.dead).map(pelletData),
    pd: A.pDel,
    d: A.deaths,
  });
  A.newSnakes = [];
  A.pAdd = [];
  A.pDel = [];
  A.deaths = [];
}

// Messages from guests during an Arena game. Returns true if handled.
function onArenaHostMessage(conn, msg) {
  if (!A || !A.online) return false;
  const ctrl = "net:" + conn.peer;
  if (msg.t === "aim") {
    const s = A.snakes.find((x) => x.ctrl === ctrl && x.alive);
    if (s && Number.isFinite(msg.a)) {
      s.netAim = msg.a;
      s.netBoost = !!msg.b;
    }
    return true;
  }
  if (msg.t === "respawn") {
    const p = Net.players.find((q) => q.conn === conn);
    if (p && !A.snakes.some((x) => x.ctrl === ctrl && x.alive)) {
      const s = spawnArenaSnake(ctrl, p.look);
      conn.send({ t: "you", id: s.id });
    }
    return true;
  }
  return false;
}

// Keep the host's game running when its tab is in the background, because
// browsers stop drawing frames there and everyone else would freeze.
setInterval(() => {
  if (!A || !A.online || !document.hidden) return;
  const now = performance.now();
  let dt = Math.min(1, (now - A.last) / 1000);
  A.last = now;
  while (dt > 0) {
    arenaUpdate(Math.min(0.05, dt));
    dt -= 0.05;
  }
}, 50);

// ---------- Guest ----------

function startRemoteArena(msg) {
  document.body.classList.add("playing");
  A = {
    demo: false,
    online: false,
    remote: true,
    snakes: [],
    pellets: [],
    respawns: [],
    grid: new Map(),
    time: 0,
    last: performance.now(),
    paused: false,
    over: false,
    cam: { x: 0, y: 0, zoom: 0.5 },
    aim: null,
    keys: { left: false, right: false, boost: false },
    pointerBoost: false,
    lastChomp: 0,
    hint: 5,
    myId: num(msg.you),
    me: null,
    sendT: 0,
    sent: "",
  };
  for (const p of Array.isArray(msg.pellets) ? msg.pellets : []) addRemotePellet(p);
  for (const d of Array.isArray(msg.snakes) ? msg.snakes : []) addRemoteSnake(d);
  A.me = A.snakes.find((s) => s.id === A.myId) || ghostMe();
  A.cam.x = A.me.pts[0].x;
  A.cam.y = A.me.pts[0].y;
  arenaBegin(false);
}

// A stand-in while you have no snake (before spawning).
function ghostMe() {
  const at = A.me ? A.me.pts[0] : { x: 0, y: 0 };
  return { id: -1, alive: false, pts: [{ ...at }], r: 14, len: 0, best: 0, kills: 0, look: myLook(), deathReason: "" };
}

function addRemotePellet(d) {
  if (!Array.isArray(d)) return;
  const [id, x, y, v, c] = d;
  const color = Array.isArray(c) && c.length === 3 ? c.map((n) => clamp(num(n), 0, 255)) : [255, 255, 255];
  A.pellets.push(makePellet(num(id), num(x), num(y), clamp(num(v, 1), 0.1, 50), color));
}

function addRemoteSnake(d) {
  if (!d || typeof d !== "object" || A.snakes.some((s) => s.id === num(d.id))) return;
  const len = clamp(num(d.len, ARENA.startLen), 1, 100000);
  const angle = num(d.an);
  const pts = (Array.isArray(d.pts) ? d.pts : []).slice(0, 600).map((p) => ({ x: num(p?.[0]), y: num(p?.[1]) }));
  if (!pts.length) pts.push({ x: 0, y: 0 });
  const s = {
    id: num(d.id),
    ctrl: d.h ? "remote" : "bot",
    look: cleanLook(d.look),
    len, r: arenaR(len),
    angle, target: angle,
    boost: false, boosting: false,
    alive: true,
    kills: num(d.k),
    best: len,
    pts,
    net: { x: pts[0].x, y: pts[0].y, an: angle, t: performance.now() },
    deathReason: "",
  };
  shapeBody(s);
  A.snakes.push(s);
}

// An update from the host.
function applyArenaState(m) {
  if (!A || !A.remote) return;
  const now = performance.now();
  const list = (v) => (Array.isArray(v) ? v : []);

  // Food dots.
  const eaten = new Set(list(m.pd).map(num));
  if (eaten.size) A.pellets = A.pellets.filter((p) => !eaten.has(p.id));
  list(m.pa).forEach(addRemotePellet);

  // New snakes, then everyone's position.
  list(m.n).forEach(addRemoteSnake);
  const seen = new Set();
  for (const row of list(m.s)) {
    if (!Array.isArray(row)) continue;
    const [id, x, y, an, len, boosting, kills] = row.map((v) => num(v));
    const s = A.snakes.find((q) => q.id === id);
    if (!s) continue;
    seen.add(id);
    s.net = { x, y, an, t: now };
    s.boosting = !!boosting;
    if (s === A.me) {
      if (len > s.len + 0.05) chomp();
      if (kills > s.kills) {
        sfx.gold();
        buzz(30);
        toast("💥 Takedown!");
      }
    }
    s.len = clamp(len, 1, 100000);
    s.best = Math.max(s.best, s.len);
    s.kills = kills;
  }

  // Deaths.
  for (const row of list(m.d)) {
    if (!Array.isArray(row)) continue;
    const s = A.snakes.find((q) => q.id === num(row[0]));
    if (!s) continue;
    s.alive = false;
    s.deathReason = String(row[1] || "").slice(0, 60);
    if (s === A.me) {
      sfx.die();
      buzz([80, 50, 160]);
      setTimeout(() => { if (A && A.me === s && !s.alive) arenaGameOver(); }, 1200);
    }
  }
  for (const s of A.snakes) if (!seen.has(s.id) && s !== A.me) s.alive = false;
  A.snakes = A.snakes.filter((s) => s.alive || s === A.me);

  // After respawning, switch to your new snake once it shows up.
  if (A.me.id !== A.myId) {
    const s = A.snakes.find((q) => q.id === A.myId && q.alive);
    if (s) {
      A.me = s;
      A.over = false;
      A.hint = 3;
      hideOverlay();
    }
  }
}

// Every frame on a guest: move snakes smoothly toward where the host says they are.
function arenaGuestUpdate(dt) {
  A.time += dt;
  A.hint = Math.max(0, A.hint - dt);
  const now = performance.now();
  const pull = 1 - Math.pow(0.002, dt);
  for (const s of A.snakes) {
    if (!s.alive) continue;
    if (s === A.me) {
      playerSteer(s); // turn right away, so steering feels instant
    } else {
      s.target = s.net.an;
    }
    advanceHead(s, dt);
    // Where the host's snake should be by now.
    const age = Math.min(0.25, (now - s.net.t) / 1000);
    const speed = s.boosting ? ARENA.boostSpeed : ARENA.speed;
    const tx = s.net.x + Math.cos(s.net.an) * speed * age;
    const ty = s.net.y + Math.sin(s.net.an) * speed * age;
    const head = s.pts[0];
    if (Math.hypot(tx - head.x, ty - head.y) > 300) {
      head.x = tx;
      head.y = ty;
    } else {
      head.x += (tx - head.x) * pull;
      head.y += (ty - head.y) * pull;
    }
    if (s !== A.me) s.angle += angleDiff(s.angle, s.net.an) * pull;
    shapeBody(s);
  }
  updateCamera(dt);

  // Send your aim to the host.
  A.sendT += dt;
  if (A.sendT >= ARENA_NET_RATE && A.me.alive && Net.hostConn?.open) {
    A.sendT = 0;
    const msg = { t: "aim", a: Math.round(A.me.target * 100) / 100, b: A.me.boost ? 1 : 0 };
    const key = msg.a + "/" + msg.b;
    if (key !== A.sent) {
      A.sent = key;
      Net.hostConn.send(msg);
    }
  }
}

function netArenaRespawn() {
  if (Net.hostConn?.open) Net.hostConn.send({ t: "respawn" });
}

// Messages from the host about the Arena. Returns true if handled.
function onArenaGuestMessage(msg) {
  if (msg.t === "astart") {
    startRemoteArena(msg);
  } else if (msg.t === "as") {
    applyArenaState(msg);
  } else if (msg.t === "you") {
    if (A && A.remote) A.myId = num(msg.id);
  } else {
    return false;
  }
  return true;
}
