"use strict";
// Arena: a big round world where snakes move freely instead of on a grid.
// Steer toward the mouse or your finger, boost to go fast (it costs length),
// eat glowing dots to grow, and make other snakes crash into your body.
// When a snake dies it turns into a pile of dots. Bots fill the world.
//
// How the body works: the head moves forward every frame, and each body point
// is pulled behind the one in front of it, like beads on a rope.

const ARENA = {
  radius: 2600, // size of the round world
  bots: 18,
  pellets: 1400, // food dots kept in the world
  maxPellets: 3200,
  speed: 190, // world units per second
  boostSpeed: 400,
  boostCost: 5, // length lost per second while boosting
  minBoostLen: 15, // can't boost when shorter than this
  startLen: 12,
};

const ARENA_BOT_NAMES = [
  "Noodle", "Sir Wiggles", "Danger Noodle", "Spaghetti", "Zigzag", "Mr. Slurp", "Hissy Fit", "Long Boi",
  "Wormzilla", "Slinky", "Bean", "Captain Coil", "Sssteve", "Glowworm", "Twisty", "Pasta Pete",
  "Nugget", "Ribbon", "Lasso", "Tiny Tim", "Big Chungus", "Shoelace", "Zappy", "Doodle",
];
const PELLET_COLORS = ["#ff6fb5", "#38e1ff", "#a3ff47", "#ffb02e", "#a78bfa", "#ff5c5c", "#5ee7b0", "#fff07a"];
const TAU = Math.PI * 2;
const GRID_CELL = 80;

// The current arena game, or null when the grid game is on.
let A = null;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const angleDiff = (a, b) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const arenaR = (len) => 10 + Math.min(26, Math.sqrt(len) * 1.1);
// Number of body points: grows fast at first, then slower so huge snakes still fit.
const segCount = (len) => Math.round(len < 100 ? 8 + len * 0.8 : 88 + Math.sqrt(len - 100) * 8);
const GAP = 0.55; // space between body points, compared to the radius

// ---------- Setup ----------

// guests: online players when you host an Arena room ([{ ctrl, look }]).
function arenaStart(demo = false, guests = null) {
  A = {
    demo,
    online: !!guests, // true when you host an online Arena
    remote: false, // true when you joined someone else's Arena
    nextId: 1,
    nextPellet: 1,
    // What changed since the last online update (host only).
    newSnakes: [], pAdd: [], pDel: [], deaths: [],
    sendT: 0,
    snakes: [],
    pellets: [],
    respawns: [], // [time, isPlayer]
    grid: new Map(),
    time: 0,
    last: performance.now(),
    paused: false,
    over: false,
    cam: { x: 0, y: 0, zoom: 0.5 },
    aim: null, // where the mouse or finger points, relative to the board center
    keys: { left: false, right: false, boost: false },
    pointerBoost: false,
    lastChomp: 0,
    hint: demo ? 0 : 5, // seconds to show the controls hint
  };
  for (let i = 0; i < ARENA.pellets; i++) addPellet();
  A.me = spawnArenaSnake(demo ? "bot" : "p1", myLook());
  for (const g of guests || []) spawnArenaSnake(g.ctrl, g.look);
  for (let i = 0; i < ARENA.bots - (guests || []).length; i++) spawnArenaSnake("bot", botLook());
  A.newSnakes = [];
  A.pAdd = [];
  A.cam.x = A.me.pts[0].x;
  A.cam.y = A.me.pts[0].y;
  arenaBegin(demo);
}

// Shared by local and online games once A is ready.
function arenaBegin(demo) {
  hideOverlay();
  document.body.classList.toggle("arena-play", !demo);
  if (!demo) {
    data.stats.games++;
    persist();
  }
  $("#pauseBtn").textContent = "❚❚";
}

function arenaStop() {
  A = null;
  document.body.classList.remove("arena-play");
  hideOverlay();
}

// Show the arena demo in the menu when Arena is picked, and the grid demo otherwise.
function syncMenuDemo() {
  if (isPlaying()) return;
  if (data.last.players === "arena") {
    if (!A) arenaStart(true);
  } else if (A) {
    arenaStop();
    newGame(true);
  }
}

function botLook() {
  const skins = SKINS.filter((s) => !s.custom);
  const skin = skins[rand(skins.length)];
  const hats = Object.keys(HATS);
  const used = A.snakes.map((s) => s.alive && s.look.name);
  const free = ARENA_BOT_NAMES.filter((n) => !used.includes(n));
  return {
    name: free.length ? free[rand(free.length)] : ARENA_BOT_NAMES[rand(ARENA_BOT_NAMES.length)],
    body: skin.body || "#ffffff",
    head: skin.head || "#ffffff",
    rainbow: !!skin.rainbow,
    round: !!skin.round,
    pattern: ["solid", "stripes", "fade"][rand(3)],
    eyes: Object.keys(EYES)[rand(Object.keys(EYES).length)],
    hat: Math.random() < 0.25 ? hats[1 + rand(hats.length - 1)] : "none",
  };
}

// A random point in the world, at least `away` units from every snake.
function freeSpot(away) {
  let best = null;
  for (let tries = 0; tries < 25; tries++) {
    const a = Math.random() * TAU;
    const d = Math.sqrt(Math.random()) * ARENA.radius * 0.8;
    const p = { x: Math.cos(a) * d, y: Math.sin(a) * d };
    let near = Infinity;
    for (const s of A.snakes) {
      if (!s.alive) continue;
      for (let i = 0; i < s.pts.length; i += 4) near = Math.min(near, Math.hypot(s.pts[i].x - p.x, s.pts[i].y - p.y));
    }
    if (near > away) return p;
    if (!best || near > best.near) best = { ...p, near };
  }
  return best;
}

function spawnArenaSnake(ctrl, look) {
  const pos = freeSpot(500);
  const angle = Math.random() * TAU;
  const s = {
    id: A.nextId++,
    ctrl, look,
    len: ARENA.startLen,
    r: arenaR(ARENA.startLen),
    angle, target: angle,
    boost: false, boosting: false,
    alive: true,
    kills: 0,
    best: ARENA.startLen,
    pts: [],
    dropT: 0,
    think: 0,
    goal: null,
    deathReason: "",
  };
  const gap = s.r * GAP;
  for (let i = 0; i < segCount(s.len); i++) {
    s.pts.push({ x: pos.x - Math.cos(angle) * gap * i, y: pos.y - Math.sin(angle) * gap * i });
  }
  A.snakes.push(s);
  if (A.online) A.newSnakes.push(s);
  return s;
}

function addPellet(x, y, v, color) {
  if (x === undefined) {
    const a = Math.random() * TAU;
    const d = Math.sqrt(Math.random()) * (ARENA.radius - 40);
    x = Math.cos(a) * d;
    y = Math.sin(a) * d;
    v = 0.5 + Math.random();
  }
  // color can be "#rrggbb", an [r, g, b] array, or empty for a random one.
  const c = Array.isArray(color) ? color : hexRgb(color || PELLET_COLORS[rand(PELLET_COLORS.length)]);
  const p = makePellet(A.nextPellet++, x, y, v, c);
  A.pellets.push(p);
  if (A.online) A.pAdd.push(p);
}

function makePellet(id, x, y, v, c) {
  return {
    id, x, y, v, c,
    r: clamp(3 + v * 2.2, 4, 15),
    core: rgb(c),
    glow: rgb(c, 1, 0.22),
    ph: Math.random() * TAU,
    dead: false,
  };
}

// Remove eaten dots (and tell online guests which ones).
function sweepPellets() {
  if (A.online) for (const p of A.pellets) if (p.dead) A.pDel.push(p.id);
  A.pellets = A.pellets.filter((p) => !p.dead);
}

// ---------- Spatial grid: finds nearby body points fast ----------

const gridKey = (x, y) => (Math.floor(x / GRID_CELL) + 500) * 4096 + (Math.floor(y / GRID_CELL) + 500);

function buildGrid() {
  const g = new Map();
  for (const s of A.snakes) {
    if (!s.alive) continue;
    for (let i = 0; i < s.pts.length; i++) {
      const p = s.pts[i];
      const k = gridKey(p.x, p.y);
      let list = g.get(k);
      if (!list) g.set(k, (list = []));
      list.push(s, i);
    }
  }
  A.grid = g;
}

// Calls fn(snake, pointIndex) for body points near (x, y). Stops if fn returns true.
function forNear(x, y, fn) {
  const cx = Math.floor(x / GRID_CELL), cy = Math.floor(y / GRID_CELL);
  for (let gx = cx - 1; gx <= cx + 1; gx++) {
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      const list = A.grid.get((gx + 500) * 4096 + (gy + 500));
      if (!list) continue;
      for (let j = 0; j < list.length; j += 2) if (fn(list[j], list[j + 1])) return true;
    }
  }
  return false;
}

// Is (x, y) dangerous for snake s? (near the edge or another snake's body)
function blocked(s, x, y, margin = 8) {
  if (Math.hypot(x, y) > ARENA.radius - s.r * 2 - 20) return true;
  return forNear(x, y, (o, i) => {
    if (o === s) return false;
    const p = o.pts[i];
    const r = o.r + s.r + margin;
    return (p.x - x) ** 2 + (p.y - y) ** 2 < r * r;
  });
}

// ---------- Update ----------

function arenaFrame(now) {
  const dt = Math.min(0.05, (now - A.last) / 1000);
  A.last = now;
  if (A.remote) arenaGuestUpdate(dt);
  else if (!A.paused) arenaUpdate(dt);
  arenaRender(now);
}

function arenaUpdate(dt) {
  A.time += dt;
  A.hint = Math.max(0, A.hint - dt);
  for (const s of A.snakes) {
    if (!s.alive) continue;
    if (s.ctrl === "bot") botThink(s, dt);
    else if (s.ctrl === "p1") playerSteer(s);
    else {
      // An online guest: use the aim they sent.
      s.target = s.netAim ?? s.angle;
      s.boost = !!s.netBoost;
    }
    moveSnake(s, dt);
  }
  buildGrid();
  for (const s of A.snakes) if (s.alive) checkCrash(s);
  eatPellets(dt);
  A.snakes = A.snakes.filter((s) => s.alive || s === A.me);

  // Bring dead bots back, and refill food.
  A.respawns = A.respawns.filter(([t, isMe]) => {
    if (A.time < t) return true;
    if (isMe) {
      A.snakes = A.snakes.filter((s) => s !== A.me);
      A.me = spawnArenaSnake("bot", myLook());
    } else {
      spawnArenaSnake("bot", botLook());
    }
    return false;
  });
  const natural = ARENA.pellets - A.pellets.length;
  for (let i = 0; i < Math.min(30, natural); i++) addPellet();
  if (A.pellets.length > ARENA.maxPellets) {
    A.pellets.slice(0, A.pellets.length - ARENA.maxPellets).forEach((p) => { p.dead = true; });
    sweepPellets();
  }
  updateCamera(dt);
  if (A.online) arenaNetTick(dt);
}

// The camera follows your snake and zooms out as you grow.
function updateCamera(dt) {
  const h = A.me.pts[0];
  const W = cv.width;
  const zoom = W / (480 + A.me.r * 22);
  const k = 1 - Math.pow(0.0005, dt);
  A.cam.x += (h.x - A.cam.x) * k;
  A.cam.y += (h.y - A.cam.y) * k;
  A.cam.zoom += (zoom - A.cam.zoom) * k * 0.5;
}

function playerSteer(s) {
  if (A.keys.left || A.keys.right) {
    s.target = s.angle + (A.keys.right ? 0.7 : 0) - (A.keys.left ? 0.7 : 0);
  } else if (A.aim) {
    s.target = Math.atan2(A.aim.y, A.aim.x);
  }
  s.boost = A.keys.boost || A.pointerBoost;
}

// Turn toward the target (slower when big) and move the head forward.
function advanceHead(s, dt) {
  const maxTurn = (4.4 / (1 + (s.r - 12) / 28)) * dt;
  s.angle += clamp(angleDiff(s.angle, s.target), -maxTurn, maxTurn);
  const speed = (s.boosting ? ARENA.boostSpeed : ARENA.speed) * dt;
  const head = s.pts[0];
  head.x += Math.cos(s.angle) * speed;
  head.y += Math.sin(s.angle) * speed;
}

function moveSnake(s, dt) {
  s.boosting = s.boost && s.len > ARENA.minBoostLen;
  advanceHead(s, dt);

  // Boosting burns length and leaves a trail of dots.
  if (s.boosting) {
    s.len -= ARENA.boostCost * dt;
    s.dropT += dt;
    if (s.dropT > 0.15) {
      s.dropT = 0;
      const tail = s.pts[s.pts.length - 1];
      addPellet(tail.x, tail.y, ARENA.boostCost * 0.15 * 0.8, segColor(s.look, 1, 2, performance.now()));
    }
  }
  shapeBody(s);
}

// Match the body to the length, and pull each point behind the one in front.
function shapeBody(s) {
  // Grow or shrink the body to match the length.
  s.r = arenaR(s.len);
  const n = segCount(s.len);
  while (s.pts.length < n) s.pts.push({ ...s.pts[s.pts.length - 1] });
  if (s.pts.length > n) s.pts.length = n;

  // Each point follows the one in front of it.
  const gap = s.r * GAP;
  for (let i = 1; i < s.pts.length; i++) {
    const a = s.pts[i - 1], b = s.pts[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    if (d > gap) {
      b.x = a.x + (dx / d) * gap;
      b.y = a.y + (dy / d) * gap;
    }
  }
}

function checkCrash(s) {
  const h = s.pts[0];
  if (Math.hypot(h.x, h.y) > ARENA.radius - s.r) return killArena(s, null, "hit the edge of the world");
  let killer = null;
  forNear(h.x, h.y, (o, i) => {
    if (o === s || !o.alive) return false;
    const p = o.pts[i];
    const r = s.r * 0.7 + o.r * 0.85;
    if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 < r * r) {
      killer = o;
      return true;
    }
    return false;
  });
  if (killer) killArena(s, killer, `crashed into ${killer.look.name}`);
}

function killArena(s, killer, reason) {
  s.alive = false;
  s.deathReason = reason;
  // The body turns into dots worth most of its length.
  const count = Math.ceil(s.pts.length / 2);
  const value = (s.len * 0.8) / count;
  for (let i = 0; i < s.pts.length; i += 2) {
    const p = s.pts[i];
    const color = segColor(s.look, Math.floor(i / 3), s.pts.length / 3, performance.now());
    addPellet(p.x + (Math.random() - 0.5) * s.r, p.y + (Math.random() - 0.5) * s.r, value, color);
  }
  if (killer) killer.kills++;
  if (A.online) A.deaths.push([s.id, reason]);

  const mine = s === A.me;
  if (!A.demo && killer === A.me) {
    sfx.gold();
    buzz(30);
    toast(`💥 You took out ${s.look.name}!`);
    arenaAch();
  }
  if (mine && !A.demo) {
    sfx.die();
    buzz([80, 50, 160]);
    setTimeout(() => { if (A && A.me === s) arenaGameOver(); }, 1200);
  } else if (s.ctrl === "bot") {
    A.respawns.push([A.time + 2 + Math.random() * 3, mine]);
  }
}

function eatPellets(dt) {
  for (const s of A.snakes) {
    if (!s.alive) continue;
    const h = s.pts[0];
    const magnet = s.r * 3 + 30;
    for (const p of A.pellets) {
      if (p.dead) continue;
      const dx = h.x - p.x, dy = h.y - p.y;
      if (Math.abs(dx) > magnet || Math.abs(dy) > magnet) continue;
      const d = Math.hypot(dx, dy);
      if (d < s.r + p.r) {
        p.dead = true;
        s.len += p.v;
        s.best = Math.max(s.best, s.len);
        if (s === A.me && !A.demo) chomp();
      } else if (d < magnet) {
        // Dots get pulled into nearby mouths.
        const pull = Math.min(d, 320 * dt);
        p.x += (dx / d) * pull;
        p.y += (dy / d) * pull;
      }
    }
  }
  sweepPellets();
}

function chomp() {
  const now = performance.now();
  if (now - A.lastChomp < 70) return;
  A.lastChomp = now;
  sfx.pellet();
  arenaAch();
}

// ---------- Bots ----------

function botThink(s, dt) {
  s.think -= dt;
  if (s.think > 0) return;
  s.think = 0.08 + Math.random() * 0.08;
  const h = s.pts[0];

  // 1. Danger ahead? Turn to the safest side.
  const reach = s.r * 3 + 70 + (s.boosting ? 90 : 0);
  const probe = (off, dist = reach) => blocked(s, h.x + Math.cos(s.angle + off) * dist, h.y + Math.sin(s.angle + off) * dist);
  if (probe(0) || probe(0, reach / 2) || probe(-0.4) || probe(0.4)) {
    const options = [-0.8, 0.8, -1.3, 1.3, -1.9, 1.9, Math.PI];
    const safe = options.find((off) => !probe(off) && !probe(off, reach / 2));
    s.target = s.angle + (safe ?? 2.2);
    s.boost = false;
    s.goal = null;
    return;
  }

  // 2. Sometimes try to cut in front of a nearby snake.
  if (s.len > 30 && Math.random() < 0.25) {
    const prey = A.snakes.find((o) => o !== s && o.alive && Math.hypot(o.pts[0].x - h.x, o.pts[0].y - h.y) < 380);
    if (prey) {
      const ph = prey.pts[0];
      const ahead = { x: ph.x + Math.cos(prey.angle) * 220, y: ph.y + Math.sin(prey.angle) * 220 };
      s.target = Math.atan2(ahead.y - h.y, ahead.x - h.x);
      s.boost = s.len > 40 && Math.random() < 0.5;
      return;
    }
  }

  // 3. Go for the best food nearby, or wander.
  if (!s.goal || s.goal.dead || Math.random() < 0.05) {
    let best = null, bestScore = 0;
    for (const p of A.pellets) {
      const dx = p.x - h.x, dy = p.y - h.y;
      if (Math.abs(dx) > 700 || Math.abs(dy) > 700) continue;
      const score = p.v / (Math.hypot(dx, dy) + 60);
      if (score > bestScore) { bestScore = score; best = p; }
    }
    s.goal = best || { x: (Math.random() - 0.5) * ARENA.radius, y: (Math.random() - 0.5) * ARENA.radius, v: 0, dead: false };
  }
  s.target = Math.atan2(s.goal.y - h.y, s.goal.x - h.x);
  s.boost = s.goal.v > 2 && s.len > 25 && Math.hypot(s.goal.x - h.x, s.goal.y - h.y) < 400;
}

// ---------- Game over, pause, achievements ----------

function arenaRank(s) {
  return A.snakes.filter((o) => o.alive && o.len > s.len).length + 1;
}

function arenaGameOver() {
  A.over = true;
  const s = A.me;
  const length = Math.floor(s.best);
  const prev = data.arenaBest || 0;
  const coins = Math.floor(length / 10) + s.kills * 3;
  data.arenaBest = Math.max(prev, length);
  earn(coins);
  persist();
  arenaAch();
  updateUI();
  renderTrophies();
  const online = A.online || A.remote;
  showOverlay(
    online ? "You got eaten!" : "Game Over!",
    `${esc(s.look.name)} ${esc(s.deathReason)}.<br>Longest <b>${length}</b> · Takedowns <b>${s.kills}</b> · Best <b>${data.arenaBest}</b>${length > prev ? " · 🎉 NEW BEST" : ""}<br>+${coins} coins 🪙`,
    online
      ? [["↻ Respawn", () => arenaRespawn()], [A.remote ? "☰ Leave room" : "☰ Menu", () => toMenu()]]
      : [["↻ Play again", () => arenaStart()], ["☰ Menu", () => toMenu()]],
  );
}

// Come back after dying in an online Arena (the game keeps going for everyone else).
function arenaRespawn() {
  if (!A || A.me.alive) return;
  hideOverlay();
  A.over = false;
  if (A.remote) return netArenaRespawn();
  A.me = spawnArenaSnake("p1", myLook());
  A.hint = 3;
}

function arenaPause(force) {
  if (!A || A.demo || A.over || A.online || A.remote) return; // online games don't pause
  A.paused = force ?? !A.paused;
  if (A.paused) {
    A.keys = { left: false, right: false, boost: false };
    A.pointerBoost = false;
    showOverlay("Paused", "Take a breather 😮‍💨", [["▶ Resume", () => arenaPause(false)], ["☰ Menu", () => toMenu()]]);
  } else {
    A.last = performance.now();
    hideOverlay();
  }
  $("#pauseBtn").textContent = A.paused ? "▶" : "❚❚";
}

function arenaAch() {
  if (!A || A.demo) return;
  const state = { arenaLen: A.me.best, arenaKills: A.me.kills };
  for (const [id, name, test] of ACHIEVEMENTS) {
    if (!id.startsWith("arena") || data.ach.includes(id) || !test(state)) continue;
    data.ach.push(id);
    persist();
    toast("🏆 " + name);
    sfx.level();
    renderTrophies();
  }
}

// ---------- Drawing ----------

function arenaRender(now) {
  resizeCanvas();
  const W = cv.width;
  const z = A.cam.zoom;
  const theme = currentTheme();
  const R = ARENA.radius;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.edge;
  ctx.fillRect(0, 0, W, W);
  ctx.setTransform(z, 0, 0, z, W / 2 - A.cam.x * z, W / 2 - A.cam.y * z);

  const half = W / 2 / z;
  const view = { x0: A.cam.x - half, y0: A.cam.y - half, x1: A.cam.x + half, y1: A.cam.y + half };
  const visible = (x, y, m) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;

  // Floor: big checker tiles inside the round world.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.clip();
  ctx.fillStyle = theme.a;
  ctx.fillRect(view.x0, view.y0, half * 2, half * 2);
  const tile = 140;
  const tx0 = Math.floor(view.x0 / tile), ty0 = Math.floor(view.y0 / tile);
  const tx1 = Math.ceil(view.x1 / tile), ty1 = Math.ceil(view.y1 / tile);
  if (data.custom.grid === "checker") {
    ctx.fillStyle = theme.b;
    for (let ty = ty0; ty < ty1; ty++) {
      for (let tx = tx0; tx < tx1; tx++) if ((tx + ty) & 1) ctx.fillRect(tx * tile, ty * tile, tile, tile);
    }
  } else if (data.custom.grid === "lines") {
    ctx.strokeStyle = theme.b;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let tx = tx0; tx <= tx1; tx++) { ctx.moveTo(tx * tile, view.y0); ctx.lineTo(tx * tile, view.y1); }
    for (let ty = ty0; ty <= ty1; ty++) { ctx.moveTo(view.x0, ty * tile); ctx.lineTo(view.x1, ty * tile); }
    ctx.stroke();
  }
  ctx.restore();

  // Glowing world edge.
  ctx.save();
  ctx.strokeStyle = data.custom.accent;
  ctx.lineWidth = 16;
  ctx.shadowColor = data.custom.accent;
  ctx.shadowBlur = 30 * z;
  ctx.globalAlpha = 0.7 + 0.2 * Math.sin(now / 400);
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Food dots.
  for (const p of A.pellets) {
    if (!visible(p.x, p.y, 30)) continue;
    const pulse = 1 + 0.18 * Math.sin(now / 280 + p.ph);
    ctx.fillStyle = p.glow;
    circ(p.x, p.y, p.r * 2.1 * pulse);
    ctx.fillStyle = p.core;
    circ(p.x, p.y, p.r * pulse * 0.8);
  }

  // Snakes: small ones first, your snake on top.
  if (A.demo && Math.floor(now / 500) !== A.lookTick) {
    A.lookTick = Math.floor(now / 500);
    A.me.look = myLook();
  }
  const order = A.snakes.filter((s) => s.alive).sort((a, b) => (a === A.me) - (b === A.me) || a.len - b.len);
  for (const s of order) drawArenaSnake(s, now, visible);

  // Names (in screen pixels, so they stay readable).
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const k = W / 500;
  for (const s of order) {
    const h = s.pts[0];
    if (!visible(h.x, h.y, 50)) continue;
    const x = (h.x - A.cam.x) * z + W / 2;
    const y = (h.y - A.cam.y) * z + W / 2 - s.r * z * (s.look.hat !== "none" ? 2.6 : 1.6);
    ctx.font = `800 ${10 * k}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.lineWidth = 3 * k;
    ctx.strokeStyle = "rgba(0,0,0,.7)";
    ctx.strokeText(s.look.name, x, y);
    // You in your accent color, other players in their snake color, bots in white.
    ctx.fillStyle = s === A.me ? data.custom.accent : s.ctrl === "bot" ? "#fff" : s.look.rainbow ? "#ffd84d" : s.look.head;
    ctx.fillText(s.look.name, x, y);
  }

  drawArenaHud(now, k);
}

function drawArenaSnake(s, now, visible) {
  const n = s.pts.length;
  const r = s.r;
  // Boost glow.
  if (s.boosting) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = n - 1; i >= 0; i -= 2) {
      const p = s.pts[i];
      if (!visible(p.x, p.y, r * 2)) continue;
      ctx.fillStyle = rgb(segColor(s.look, Math.floor(i / 3), n / 3, now), 1, 0.16 + 0.08 * Math.sin(now / 60 + i));
      circ(p.x, p.y, r * 1.7);
    }
    ctx.restore();
  }
  // Body: a shadow circle plus a lighter circle for each point gives a scaly look.
  for (let i = n - 1; i >= 0; i--) {
    const p = s.pts[i];
    if (!visible(p.x, p.y, r)) continue;
    const col = segColor(s.look, Math.floor(i / 3), n / 3, now);
    ctx.fillStyle = rgb(col, 0.6);
    circ(p.x, p.y, r);
    ctx.fillStyle = rgb(col);
    circ(p.x - r * 0.08, p.y - r * 0.1, r * 0.82);
  }
  // Face.
  const h = s.pts[0];
  if (!visible(h.x, h.y, r * 3)) return;
  const cos = Math.cos(s.angle), sin = Math.sin(s.angle);
  const eyes = [-1, 1].map((side) => ({
    x: h.x + cos * r * 0.35 - sin * side * r * 0.48,
    y: h.y + sin * r * 0.35 + cos * side * r * 0.48,
  }));
  drawEyes({ alive: true, look: s.look }, eyes, r * 2.4, now);
  if (s.look.hat !== "none") drawEmoji(s.look.hat, h.x, h.y - r * 1.15, r * 1.7);
}

function drawArenaHud(now, k) {
  const W = cv.width;
  const alive = A.snakes.filter((s) => s.alive).sort((a, b) => b.len - a.len);

  // Leaderboard, top right.
  const top = alive.slice(0, 8);
  const lx = W - 10 * k, ly = 12 * k;
  ctx.fillStyle = "rgba(5,6,12,.55)";
  ctx.beginPath();
  ctx.roundRect(W - 132 * k, 6 * k, 126 * k, (22 + top.length * 13) * k, 8 * k);
  ctx.fill();
  ctx.textBaseline = "top";
  ctx.font = `900 ${9 * k}px system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.fillText("🏆 Leaderboard", W - 124 * k, ly);
  ctx.font = `700 ${8.5 * k}px system-ui, sans-serif`;
  top.forEach((s, i) => {
    const y = ly + (15 + i * 13) * k;
    ctx.fillStyle = s === A.me ? data.custom.accent : "rgba(255,255,255,.85)";
    ctx.textAlign = "left";
    ctx.fillText(`${i + 1}. ${s.look.name.slice(0, 12)}`, W - 124 * k, y);
    ctx.textAlign = "right";
    ctx.fillText(Math.floor(s.len), lx, y);
  });

  // Mini map, bottom right.
  const mr = 34 * k;
  const mx = W - mr - 10 * k, my = W - mr - 10 * k;
  ctx.fillStyle = "rgba(5,6,12,.6)";
  circ(mx, my, mr);
  ctx.strokeStyle = data.custom.accent;
  ctx.lineWidth = 1.5 * k;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, TAU);
  ctx.stroke();
  for (const s of alive) {
    const h = s.pts[0];
    const human = s.ctrl !== "bot";
    ctx.fillStyle = s === A.me ? data.custom.accent : human ? "#fff" : "rgba(255,255,255,.4)";
    circ(mx + (h.x / ARENA.radius) * mr, my + (h.y / ARENA.radius) * mr, human ? 3 * k : clamp(s.r / 12, 1, 2.5) * k);
  }

  if (A.demo) return;

  // Your stats, bottom left.
  const me = A.me;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.font = `900 ${11 * k}px system-ui, sans-serif`;
  ctx.lineWidth = 3 * k;
  ctx.strokeStyle = "rgba(0,0,0,.6)";
  const line1 = `Length ${Math.floor(me.len)}`;
  const line2 = me.alive ? `Rank ${arenaRank(me)} of ${alive.length} · Takedowns ${me.kills}` : "";
  ctx.strokeText(line1, 10 * k, W - 24 * k);
  ctx.fillStyle = "#fff";
  ctx.fillText(line1, 10 * k, W - 24 * k);
  ctx.font = `700 ${8.5 * k}px system-ui, sans-serif`;
  ctx.strokeText(line2, 10 * k, W - 10 * k);
  ctx.fillStyle = "rgba(255,255,255,.8)";
  ctx.fillText(line2, 10 * k, W - 10 * k);

  // How to play, for the first few seconds.
  if (A.hint > 0) {
    const touch = matchMedia("(pointer: coarse)").matches;
    const text = touch ? "Drag to steer · hold ⚡ or use 2 fingers to boost" : "Mouse to steer · hold click or Space to boost";
    ctx.globalAlpha = Math.min(1, A.hint);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${11 * k}px system-ui, sans-serif`;
    ctx.strokeText(text, W / 2, W * 0.3);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, W / 2, W * 0.3);
    ctx.globalAlpha = 1;
  }
}

// ---------- Input ----------

const arenaStage = $("#frame");
const arenaTouches = new Map();
const arenaActive = () => A && !A.demo && isPlaying();

// Where the pointer is, relative to the board center (which is your head).
function aimFrom(e) {
  const box = arenaStage.getBoundingClientRect();
  A.aim = { x: e.clientX - (box.left + box.width / 2), y: e.clientY - (box.top + box.height / 2) };
}

arenaStage.addEventListener("pointerdown", (e) => {
  if (!arenaActive() || e.target.closest("button")) return;
  if (e.pointerType === "mouse") {
    if (e.button === 0) A.pointerBoost = true;
    aimFrom(e);
    return;
  }
  arenaTouches.set(e.pointerId, true);
  if (arenaTouches.size === 1) aimFrom(e);
  else A.pointerBoost = true; // a second finger boosts
});

arenaStage.addEventListener("pointermove", (e) => {
  if (!arenaActive()) return;
  if (e.pointerType === "mouse" || arenaTouches.keys().next().value === e.pointerId) aimFrom(e);
});

function arenaPointerUp(e) {
  if (!A) return;
  if (e.pointerType === "mouse") A.pointerBoost = false;
  arenaTouches.delete(e.pointerId);
  if (e.pointerType !== "mouse" && arenaTouches.size < 2) A.pointerBoost = false;
}
addEventListener("pointerup", arenaPointerUp);
addEventListener("pointercancel", arenaPointerUp);
arenaStage.addEventListener("contextmenu", (e) => { if (arenaActive()) e.preventDefault(); });

const boostBtn = $("#boostBtn");
boostBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (arenaActive()) A.pointerBoost = true;
});
boostBtn.addEventListener("pointerup", () => { if (A) A.pointerBoost = false; });
boostBtn.addEventListener("pointerleave", () => { if (A) A.pointerBoost = false; });

// Keyboard: returns true if the arena used the key.
function arenaKey(e, down) {
  if (!arenaActive()) return false;
  const code = e.code;
  if (code === "ArrowLeft" || code === "KeyA") A.keys.left = down;
  else if (code === "ArrowRight" || code === "KeyD") A.keys.right = down;
  else if (code === "ArrowUp" || code === "KeyW" || code === "Space") A.keys.boost = down;
  else if (!down) return true;
  else if (code === "KeyP") arenaPause();
  else if (code === "KeyR" || (code === "Enter" && A.over)) {
    if (A.online || A.remote) arenaRespawn();
    else arenaStart();
  }
  else if (code === "Escape") toMenu();
  else return false;
  e.preventDefault();
  if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(code)) A.aim = null;
  return true;
}
addEventListener("keyup", (e) => arenaKey(e, false));
