"use strict";
// The bot: plays the menu demo and the "Bots" multiplayer mode.

function aiSteer(snake) {
  if (!S.foods.length) return;
  const n = S.size;
  const head = snake.body[0];
  const blocked = new Set(S.rocks.map(cellKey));
  for (const s of aliveSnakes()) for (const p of s.body.slice(0, -1)) blocked.add(cellKey(p));
  // Stay away from cells right next to other snakes' heads.
  const danger = new Set();
  for (const s of aliveSnakes()) {
    if (s === snake) continue;
    for (const d of Object.values(DIRS)) danger.add(cellKey({ x: s.body[0].x + d.x, y: s.body[0].y + d.y }));
  }
  const wrap = (x, y) => (S.wrap ? [(x + n) % n, (y + n) % n] : [x, y]);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const options = [];

  for (const d of Object.values(DIRS)) {
    if (d.x === -snake.dir.x && d.y === -snake.dir.y) continue;
    const [x, y] = wrap(head.x + d.x, head.y + d.y);
    if (!inside(x, y) || blocked.has(x + "," + y)) continue;
    // Avoid moves into pockets smaller than the snake.
    const space = flood(x, y, blocked, snake.body.length + 2, wrap, inside);
    const dist = Math.min(...S.foods.map((f) => Math.abs(x - f.x) + Math.abs(y - f.y)));
    const risky = danger.has(x + "," + y) ? 50 : 0;
    options.push({ d, score: (space > snake.body.length ? 0 : 1000 - space) + risky + dist + Math.random() * 0.5 });
  }
  if (options.length) {
    options.sort((a, b) => a.score - b.score);
    snake.queue = [options[0].d];
  }
}

function flood(sx, sy, blocked, limit, wrap, inside) {
  const seen = new Set([sx + "," + sy]);
  const queue = [[sx, sy]];
  while (queue.length && seen.size < limit) {
    const [x, y] = queue.shift();
    for (const d of Object.values(DIRS)) {
      const [nx, ny] = wrap(x + d.x, y + d.y);
      const key = nx + "," + ny;
      if (inside(nx, ny) && !blocked.has(key) && !seen.has(key)) {
        seen.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return seen.size;
}
