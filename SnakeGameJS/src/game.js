"use strict";
// Game rules for one or more snakes: movement, food, power-ups, crashes and winning.

const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const FLIP = { up: "down", down: "up", left: "right", right: "left" };
const OTHER_COLORS = [
  { body: "#38e1ff", head: "#b9f3ff" },
  { body: "#ffb02e", head: "#ffe0a3" },
  { body: "#a3ff47", head: "#e2ffc2" },
];
const BOT_NAMES = ["Botty", "Nugget", "Mr. Noodle"];

// S holds the current game. In the menu it runs a demo snake played by the bot.
// Each snake's `ctrl` says who steers it: "p1", "p2", "bot", "net:<id>" (online guest) or "remote".
let S = null;

const rand = (n) => Math.floor(Math.random() * n);
const cellKey = (c) => c.x + "," + c.y;
const same = (a) => (b) => a.x === b.x && a.y === b.y;
const dirName = (d) => Object.keys(DIRS).find((k) => DIRS[k] === d) || "right";
const aliveSnakes = () => S.snakes.filter((s) => s.alive);
const me = () => S.snakes[S.me];
const isMulti = () => S.snakes.length > 1;
const isLocalHuman = (s) => s.ctrl === "p1" || s.ctrl === "p2";

function myLook() {
  const skin = currentSkin();
  const c = data.custom;
  return {
    name: (c.name || "Snek").slice(0, 16),
    body: skin.custom ? c.body : skin.body || "#ffffff",
    head: skin.custom ? c.head : skin.head || "#ffffff",
    rainbow: !!skin.rainbow,
    round: !!skin.round,
    pattern: c.pattern,
    eyes: c.eyes,
    hat: c.hat,
  };
}

function otherLook(i, name) {
  const col = OTHER_COLORS[(i - 1) % OTHER_COLORS.length];
  return { name, ...col, rainbow: false, round: false, pattern: "solid", eyes: ["angry", "cute", "cool"][(i - 1) % 3], hat: "none" };
}

// Start corners: top-left, bottom-right, top-right, bottom-left.
function spawn(i, n) {
  const k = [4, 3, 2, 1, 0];
  if (i === 1) return { body: k.map((v) => ({ x: n - 1 - v, y: n - 2 })), dir: DIRS.left };
  if (i === 2) return { body: k.map((v) => ({ x: n - 2, y: v })), dir: DIRS.down };
  if (i === 3) return { body: k.map((v) => ({ x: 1, y: n - 1 - v })), dir: DIRS.up };
  return { body: k.map((v) => ({ x: v, y: 1 })), dir: DIRS.right };
}

function makeSnake(i, n, ctrl, look) {
  const start = spawn(i, n);
  return {
    id: i, ctrl, look,
    body: start.body,
    prev: start.body.map((p) => ({ ...p })),
    dir: start.dir,
    queue: [],
    alive: true,
    score: 0, apples: 0, combo: 1, lastEat: 0, level: 1, goldEaten: 0, bombEaten: false,
    power: null, powerUntil: 0,
    deathReason: "",
  };
}

// Settings for a new game, read from the menu.
function buildConfig(demo, kind) {
  const mapName = $("#map").value;
  const map = MAPS[mapName];
  let rocks = map.rocks;
  if (rocks === "random") {
    rocks = [];
    for (let i = 0; i < 22; i++) rocks.push([2 + rand(map.size - 4), 3 + rand(map.size - 5)]);
  }
  return {
    kind,
    diff: demo ? "normal" : $("#difficulty").value,
    mapName,
    mode: demo || kind !== "solo" ? "normal" : $("#mode").value,
    size: map.size,
    wrap: !!map.wrap,
    rocks,
  };
}

function newGame(demo = false) {
  const kind = demo ? "solo" : data.last.players;
  if (kind === "online") return netStartGame();
  const cfg = buildConfig(demo, kind);
  const players = [{ ctrl: demo ? "bot" : "p1", look: myLook() }];
  if (kind === "local2") players.push({ ctrl: "p2", look: otherLook(1, "Player 2") });
  if (kind === "bots") {
    for (let i = 1; i <= data.last.bots; i++) players.push({ ctrl: "bot", look: otherLook(i, BOT_NAMES[i - 1]) });
  }
  setupGame(cfg, demo, players);
}

function setupGame(cfg, demo, players) {
  S = {
    ...cfg,
    demo,
    remote: false,
    rocks: cfg.rocks.map(([x, y]) => ({ x, y })),
    snakes: players.map((p, i) => makeSnake(i, cfg.size, p.ctrl, p.look)),
    foods: [],
    items: [],
    tick: 0,
    running: true, paused: false, over: false, won: false,
    pausedAt: 0,
    lastStep: performance.now(),
    me: 0,
  };
  refillFood();
  particles.length = 0;
  hideOverlay();
  if (!demo) {
    data.last.diff = cfg.diff;
    data.last.map = cfg.mapName;
    if (cfg.kind === "solo") data.last.mode = cfg.mode;
    data.stats.games++;
    persist();
  }
  updateUI();
}

function wantedFood() {
  return isMulti() ? Math.min(3, S.snakes.length) : 1;
}

function refillFood() {
  while (S.foods.length < wantedFood()) {
    const c = freeCell();
    if (!c) break;
    S.foods.push(c);
  }
}

function freeCell() {
  const used = new Set([...S.snakes.flatMap((s) => s.body), ...S.rocks, ...S.items, ...S.foods].map(cellKey));
  const free = [];
  for (let y = 0; y < S.size; y++) {
    for (let x = 0; x < S.size; x++) if (!used.has(x + "," + y)) free.push({ x, y });
  }
  return free.length ? free[rand(free.length)] : null;
}

// Milliseconds between moves right now.
function delay() {
  if (S.remote) return S.netDelay || 75;
  if (S.demo) return 95;
  let d = SPEEDS[S.diff];
  if (!isMulti() && S.mode !== "chill") d -= (S.snakes[0].level - 1) * 5;
  d = Math.max(22, d);
  if (S.snakes.some((s) => s.alive && s.power === "slow")) d *= 1.8;
  return d;
}

function canSteer() {
  return S && S.running && !S.paused && !S.demo;
}

function pushDir(s, d) {
  const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
  if ((d.x === -last.x && d.y === -last.y) || d === last || s.queue.length >= 2) return;
  s.queue.push(d);
}

// Turn a player's snake to a grid direction: "up", "down", "left" or "right".
function turn(name, player = "p1") {
  if (!canSteer()) return;
  if (S.remote) return netSendDir(name);
  const s = S.snakes.find((x) => x.ctrl === player);
  if (!s || !s.alive) return;
  if (S.mode === "banana") name = FLIP[name];
  pushDir(s, DIRS[name]);
}

// Turn left or right compared to where the snake is going.
function turnRelative(side, player = "p1") {
  if (!canSteer()) return;
  const s = S.remote ? me() : S.snakes.find((x) => x.ctrl === player);
  if (!s || !s.alive) return;
  if (S.mode === "banana") side = side === "left" ? "right" : "left";
  const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
  const d = side === "left" ? { x: last.y, y: -last.x } : { x: -last.y, y: last.x };
  const name = Object.keys(DIRS).find((k) => DIRS[k].x === d.x && DIRS[k].y === d.y);
  if (S.remote) netSendDir(name);
  else pushDir(s, DIRS[name]);
}

// Direction sent by an online guest (host only).
function applyNetDir(snake, name) {
  if (snake && snake.alive && DIRS[name]) pushDir(snake, DIRS[name]);
}

function step() {
  S.tick++;
  const now = performance.now();
  const live = aliveSnakes();
  for (const s of live) {
    s.prev = s.body.map((p) => ({ ...p }));
    if (s.ctrl === "bot") aiSteer(s);
    if (s.queue.length) s.dir = s.queue.shift();
    if (s.power && now > s.powerUntil) s.power = null;
  }

  // Where every snake's head goes next.
  const moves = live.map((s) => {
    const h = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
    const out = h.x < 0 || h.y < 0 || h.x >= S.size || h.y >= S.size;
    if (out && (S.wrap || S.mode === "zen")) {
      h.x = (h.x + S.size) % S.size;
      h.y = (h.y + S.size) % S.size;
    } else if (out) {
      return { s, h, dead: "bonked the wall" };
    }
    return { s, h, eat: S.foods.some(same(h)) };
  });

  // Cells that will be taken. A tail moves away unless that snake is eating.
  const owner = new Map();
  for (const m of moves) {
    const cells = m.eat || m.dead ? m.s.body : m.s.body.slice(0, -1);
    for (const p of cells) owner.set(cellKey(p), m.s);
  }
  const rocks = new Set(S.rocks.map(cellKey));
  const heads = new Map();
  for (const m of moves) if (!m.dead) heads.set(cellKey(m.h), (heads.get(cellKey(m.h)) || 0) + 1);

  for (const m of moves) {
    if (m.dead || m.s.power === "ghost" || S.mode === "zen") continue;
    const k = cellKey(m.h);
    if (rocks.has(k)) m.dead = "headbutted a rock";
    else if (owner.has(k)) m.dead = owner.get(k) === m.s ? "ate itself lol" : `crashed into ${owner.get(k).look.name}`;
    else if (heads.get(k) > 1) m.dead = "bonked heads";
  }

  for (const m of moves) {
    if (m.dead) {
      killSnake(m.s, m.dead);
      continue;
    }
    m.s.body.unshift(m.h);
    if (m.eat) eatFood(m.s, m.h);
    else m.s.body.pop();
  }

  for (const s of aliveSnakes()) {
    const idx = S.items.findIndex(same(s.body[0]));
    if (idx >= 0) useItem(s, S.items.splice(idx, 1)[0]);
    if (s.combo > 1 && now - s.lastEat > 3500) s.combo = 1;
  }
  S.items = S.items.filter((it) => S.tick < it.expires);
  if (!S.demo && S.items.length < 2 && Math.random() < 0.03 * Math.min(2, S.snakes.length)) spawnItem();

  const mine = me();
  if (mine && mine.alive) emitTrail(mine.body[mine.body.length - 1]);
  checkEnd();
  if (!S.demo) updateUI();
  if (S.kind === "online") netBroadcastState();
}

function eatFood(s, head) {
  S.foods = S.foods.filter((f) => !same(head)(f));
  const now = performance.now();
  s.combo = now - s.lastEat < 3500 ? Math.min(s.combo + 1, 10) : 1;
  s.lastEat = now;
  addScore(s, s.combo);
  s.apples++;
  burst(head, "#ff4d7e");
  if (!S.demo && isLocalHuman(s)) {
    earn(1);
    data.stats.apples++;
    sfx.apple(s.combo);
    buzz(15);
  }
  const level = Math.floor(s.apples / APPLES_PER_LEVEL) + 1;
  if (level > s.level) {
    s.level = level;
    if (!S.demo && !isMulti()) {
      sfx.level();
      toast(`Level ${level}! Faster now 😈`);
    }
  }
  refillFood();
  if (!isMulti() && !S.foods.length) endGame(true);
}

function spawnItem() {
  const c = freeCell();
  if (!c) return;
  const r = Math.random();
  const type = r < 0.28 ? "gold" : r < 0.48 ? "slow" : r < 0.66 ? "ghost" : r < 0.8 ? "scissors" : "bomb";
  S.items.push({ ...c, type, expires: S.tick + 90 });
}

function useItem(s, it) {
  const mine = isLocalHuman(s);
  burst(it, it.type === "bomb" ? "#ff8800" : "#ffe27a", 20);
  if (mine) buzz(25);
  const say = (msg) => { if (mine) toast(isMulti() ? `${s.look.name}: ${msg}` : msg); };
  switch (it.type) {
    case "gold":
      s.goldEaten++;
      addScore(s, 5);
      if (mine) { earn(5); sfx.gold(); }
      say("⭐ Golden apple! +5");
      break;
    case "slow":
      givePower(s, "slow");
      if (mine) sfx.slow();
      say(isMulti() ? "🐢 Slow-mo for everyone" : "🐢 Slow-mo");
      break;
    case "ghost":
      givePower(s, "ghost");
      if (mine) sfx.ghost();
      say("👻 Ghost mode");
      break;
    case "scissors":
      if (s.body.length > 6) s.body.length = Math.max(3, Math.ceil(s.body.length / 2));
      if (mine) sfx.power();
      say("✂️ Snip snip");
      break;
    case "bomb":
      s.bombEaten = true;
      if (!S.demo) sfx.boom();
      kick(16);
      if (S.mode === "zen" || s.power === "ghost") {
        s.body.length = Math.max(3, s.body.length - 5);
        say("💣 Ouch, lost 5");
      } else {
        killSnake(s, "ate a bomb. Why? lol");
      }
      break;
  }
}

function givePower(s, power) {
  s.power = power;
  s.powerUntil = performance.now() + 6000;
}

function killSnake(s, reason) {
  s.alive = false;
  s.deathReason = reason;
  s.queue = [];
  if (!S.demo && isLocalHuman(s)) {
    sfx.die();
    buzz([80, 50, 160]);
    kick(14);
  }
  if (!isMulti()) return; // keep the body so the game-over screen shows it
  // In multiplayer a dead snake turns into food lol
  const rgbBody = s.look.body;
  s.body.forEach((p, i) => {
    if (i % 3 === 0) burst(p, rgbBody, 4);
    const inside = p.x >= 0 && p.y >= 0 && p.x < S.size && p.y < S.size;
    if (i % 2 === 0 && inside && S.foods.length < 14 && !S.foods.some(same(p))) S.foods.push({ x: p.x, y: p.y });
  });
  s.body = [];
  s.prev = [];
}

function checkEnd() {
  if (!S.running) return;
  const live = aliveSnakes();
  if (!isMulti()) {
    if (!live.length) endGame();
    return;
  }
  const humansAlive = S.snakes.some((s) => s.ctrl !== "bot" && s.alive);
  if (live.length <= 1 || (S.kind === "bots" && !humansAlive)) endGame();
}

function hiKey() {
  return `${S.diff}/${S.mapName}/${S.mode}`;
}

function addScore(s, n) {
  s.score += n;
  if (S.demo || isMulti()) return;
  const key = hiKey();
  if (s.score > (data.high[key] || 0)) {
    data.high[key] = s.score;
    persist();
  }
}

function earn(n) {
  data.coins += n;
  persist();
}

function kick(amount) {
  if (data.custom.shake) shake = Math.max(shake, (amount * cv.width) / 500);
}

// Score table rows for the end screen. Also sent to online guests.
function resultRows() {
  return [...S.snakes]
    .sort((a, b) => b.alive - a.alive || b.score - a.score)
    .map((s) => ({ name: s.look.name, color: s.look.body, score: s.score, alive: s.alive, reason: s.deathReason }));
}

function resultsHtml(rows) {
  const survivors = rows.filter((r) => r.alive).length;
  return rows
    .map((r) => {
      const color = /^#[0-9a-f]{3,8}$/i.test(r.color) ? r.color : "#fff";
      const note = r.alive ? (survivors === 1 ? "🏆" : "still alive") : esc(r.reason || "");
      return `<span style="color:${color}">■</span> ${esc(r.name)} · <b>${Number(r.score) || 0}</b> <span class="muted">${note}</span>`;
    })
    .join("<br>");
}

function endGame(win = false) {
  S.running = false;
  S.over = true;
  if (S.demo) {
    const game = S;
    setTimeout(() => { if (S === game) newGame(true); }, 1000);
    return;
  }

  let title, html;
  if (!isMulti()) {
    const s = S.snakes[0];
    if (win) sfx.win();
    const hi = data.high[hiKey()] || 0;
    const newBest = s.score >= hi && s.score > 0;
    const place = recordScore(hiKey(), s.score);
    title = win ? "YOU WIN 🎉" : "Game Over!";
    const reason = win ? "filled the whole board. GG" : s.deathReason;
    html = `${esc(s.look.name)} ${esc(reason)}.<br>Score <b>${s.score}</b> · Best <b>${hi}</b>${newBest ? " · 🎉 NEW BEST" : ""}${place ? `<br>#${place} on your leaderboard` : ""}`;
  } else {
    const live = aliveSnakes();
    const winner = live.length === 1 ? live[0] : null;
    if (winner && isLocalHuman(winner)) {
      S.won = true;
      earn(10);
      data.stats.wins = (data.stats.wins || 0) + 1;
      sfx.win();
    }
    title = winner ? `🏆 ${winner.look.name} wins!` : live.length ? "🤖 Bots win" : "Draw!";
    html = resultsHtml(resultRows()) + (S.won ? "<br>+10 coins 🪙" : "");
    if (S.kind === "online") netBroadcast({ t: "over", title, rows: resultRows() });
  }
  persist();
  checkAch();
  updateUI();
  showOverlay(title, html, [["↻ Play again", () => newGame()], ["☰ Menu", () => toMenu()]]);
}

function togglePause(force) {
  if (A) return arenaPause(force);
  if (!S || !S.running || S.demo || S.kind === "online") return;
  S.paused = force ?? !S.paused;
  const now = performance.now();
  if (S.paused) {
    S.pausedAt = now;
    showOverlay("Paused", "Take a breather 😮‍💨", [["▶ Resume", () => togglePause(false)], ["☰ Menu", () => toMenu()]]);
  } else {
    for (const s of S.snakes) if (s.power) s.powerUntil += now - S.pausedAt;
    S.lastStep = now;
    hideOverlay();
  }
  $("#pauseBtn").textContent = S.paused ? "▶" : "❚❚";
}
