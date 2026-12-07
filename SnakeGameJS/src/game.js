"use strict";
// Game rules: movement, eating, power-ups, scoring and game over.

const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const FLIP = { up: "down", down: "up", left: "right", right: "left" };

// S holds the current game. In the menu it runs a demo snake played by the AI.
let S = null;

const rand = (n) => Math.floor(Math.random() * n);
const cellKey = (c) => c.x + "," + c.y;
const same = (a) => (b) => a.x === b.x && a.y === b.y;

function newGame(demo = false) {
  const diff = demo ? "normal" : $("#difficulty").value;
  const mapName = $("#map").value;
  const mode = demo ? "normal" : $("#mode").value;
  const map = MAPS[mapName];
  let rocks = map.rocks;
  if (rocks === "random") {
    rocks = [];
    for (let i = 0; i < 22; i++) rocks.push([2 + rand(map.size - 4), 3 + rand(map.size - 5)]);
  }
  const snake = [4, 3, 2, 1, 0].map((x) => ({ x, y: 1 }));
  S = {
    demo, diff, mapName, mode,
    size: map.size,
    wrap: !!map.wrap,
    rocks: rocks.map(([x, y]) => ({ x, y })),
    snake,
    prev: snake.map((p) => ({ ...p })),
    dir: DIRS.right,
    queue: [],
    items: [],
    food: null,
    score: 0, apples: 0, level: 1, combo: 1, lastEat: 0, goldEaten: 0, bombEaten: false,
    running: true, paused: false, over: false,
    power: null, powerUntil: 0, pausedAt: 0,
    tick: 0,
    lastStep: performance.now(),
  };
  S.food = freeCell();
  particles.length = 0;
  hideOverlay();
  if (!demo) {
    data.last = { diff, map: mapName, mode };
    data.stats.games++;
    persist();
  }
  updateUI();
}

function freeCell() {
  const used = new Set([...S.snake, ...S.rocks, ...S.items, ...(S.food ? [S.food] : [])].map(cellKey));
  const free = [];
  for (let y = 0; y < S.size; y++) {
    for (let x = 0; x < S.size; x++) if (!used.has(x + "," + y)) free.push({ x, y });
  }
  return free.length ? free[rand(free.length)] : null;
}

// Milliseconds between moves right now.
function delay() {
  if (S.demo) return 95;
  let d = SPEEDS[S.diff];
  if (S.mode !== "chill") d -= (S.level - 1) * 5;
  d = Math.max(22, d);
  if (S.power === "slow") d *= 1.8;
  return d;
}

function canSteer() {
  return S && S.running && !S.paused && !S.demo;
}

function pushDir(d) {
  const last = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
  if ((d.x === -last.x && d.y === -last.y) || d === last || S.queue.length >= 2) return;
  S.queue.push(d);
}

// Turn to a grid direction: "up", "down", "left" or "right".
function turn(name) {
  if (!canSteer()) return;
  if (S.mode === "banana") name = FLIP[name];
  pushDir(DIRS[name]);
}

// Turn left or right compared to where the snake is going.
function turnRelative(side) {
  if (!canSteer()) return;
  if (S.mode === "banana") side = side === "left" ? "right" : "left";
  const last = S.queue.length ? S.queue[S.queue.length - 1] : S.dir;
  const d = side === "left" ? { x: last.y, y: -last.x } : { x: -last.y, y: last.x };
  pushDir(Object.values(DIRS).find((v) => v.x === d.x && v.y === d.y));
}

function step() {
  S.tick++;
  S.prev = S.snake.map((p) => ({ ...p }));
  if (S.demo) aiSteer();
  if (S.queue.length) S.dir = S.queue.shift();
  const now = performance.now();
  if (S.power && now > S.powerUntil) S.power = null;

  const head = { x: S.snake[0].x + S.dir.x, y: S.snake[0].y + S.dir.y };
  const out = head.x < 0 || head.y < 0 || head.x >= S.size || head.y >= S.size;
  if (out && (S.wrap || S.mode === "zen")) {
    head.x = (head.x + S.size) % S.size;
    head.y = (head.y + S.size) % S.size;
  } else if (out) {
    return die("bonked the wall");
  }

  const willEat = S.food && head.x === S.food.x && head.y === S.food.y;
  const body = willEat ? S.snake : S.snake.slice(0, -1);
  if (S.power !== "ghost" && S.mode !== "zen") {
    if (body.some(same(head))) return die("ate itself lol");
    if (S.rocks.some(same(head))) return die("headbutted a rock");
  }

  S.snake.unshift(head);
  if (willEat) eatFood(head);
  else S.snake.pop();
  if (!S.running) return;

  const idx = S.items.findIndex(same(head));
  if (idx >= 0) {
    useItem(S.items.splice(idx, 1)[0]);
    if (!S.running) return;
  }
  S.items = S.items.filter((it) => S.tick < it.expires);
  if (!S.demo && S.items.length < 2 && Math.random() < 0.03) spawnItem();
  if (S.combo > 1 && now - S.lastEat > 3500) S.combo = 1;
  emitTrail(S.snake[S.snake.length - 1]);
  if (!S.demo) updateUI();
}

function eatFood(head) {
  const now = performance.now();
  S.combo = now - S.lastEat < 3500 ? Math.min(S.combo + 1, 10) : 1;
  S.lastEat = now;
  addScore(S.combo);
  S.apples++;
  burst(head, "#ff4d7e");
  if (!S.demo) {
    earn(1);
    data.stats.apples++;
    sfx.apple();
    buzz(15);
  }
  const level = Math.floor(S.apples / APPLES_PER_LEVEL) + 1;
  if (level > S.level) {
    S.level = level;
    if (!S.demo) {
      sfx.level();
      toast(`Level ${level}! Faster now 😈`);
    }
  }
  S.food = freeCell();
  if (!S.food) die("filled the whole board. GG", true);
}

function spawnItem() {
  const c = freeCell();
  if (!c) return;
  const r = Math.random();
  const type = r < 0.28 ? "gold" : r < 0.48 ? "slow" : r < 0.66 ? "ghost" : r < 0.8 ? "scissors" : "bomb";
  S.items.push({ ...c, type, expires: S.tick + 90 });
}

function useItem(it) {
  burst(it, it.type === "bomb" ? "#ff8800" : "#ffe27a", 20);
  buzz(25);
  switch (it.type) {
    case "gold":
      S.goldEaten++;
      addScore(5);
      earn(5);
      sfx.gold();
      toast("⭐ Golden apple! +5");
      break;
    case "slow":
      setPower("slow", "🐢 Slow-mo");
      break;
    case "ghost":
      setPower("ghost", "👻 Ghost mode");
      break;
    case "scissors":
      if (S.snake.length > 6) S.snake.length = Math.max(3, Math.ceil(S.snake.length / 2));
      sfx.power();
      toast("✂️ Snip snip");
      break;
    case "bomb":
      S.bombEaten = true;
      sfx.boom();
      kick(16);
      if (S.mode === "zen" || S.power === "ghost") {
        S.snake.length = Math.max(3, S.snake.length - 5);
        toast("💣 Ouch, lost 5");
      } else {
        die("ate a bomb. Why? lol");
      }
      break;
  }
}

function setPower(power, label) {
  S.power = power;
  S.powerUntil = performance.now() + 6000;
  sfx.power();
  toast(label);
}

function hiKey() {
  return `${S.diff}/${S.mapName}/${S.mode}`;
}

function addScore(n) {
  S.score += n;
  if (S.demo) return;
  const key = hiKey();
  if (S.score > (data.high[key] || 0)) {
    data.high[key] = S.score;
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

function die(reason, win = false) {
  S.running = false;
  S.over = true;
  if (S.demo) {
    const game = S;
    setTimeout(() => { if (S === game) newGame(true); }, 1000);
    return;
  }
  if (win) sfx.level();
  else {
    sfx.die();
    buzz([80, 50, 160]);
    kick(14);
  }
  persist();
  checkAch();
  updateUI();
  const hi = data.high[hiKey()] || 0;
  const newBest = S.score >= hi && S.score > 0;
  showOverlay(
    win ? "YOU WIN 🎉" : "Game Over!",
    `${esc(data.custom.name || "Snek")} ${reason}.<br>Score <b>${S.score}</b> · Best <b>${hi}</b>${newBest ? " · 🎉 NEW BEST" : ""}`,
    [["↻ Play again", () => newGame()], ["☰ Menu", toMenu]],
  );
}

function togglePause(force) {
  if (!S || !S.running || S.demo) return;
  S.paused = force ?? !S.paused;
  const now = performance.now();
  if (S.paused) {
    S.pausedAt = now;
    showOverlay("Paused", "Take a breather 😮‍💨", [["▶ Resume", () => togglePause(false)], ["☰ Menu", toMenu]]);
  } else {
    if (S.power) S.powerUntil += now - S.pausedAt;
    S.lastStep = now;
    hideOverlay();
  }
  $("#pauseBtn").textContent = S.paused ? "▶" : "❚❚";
}
