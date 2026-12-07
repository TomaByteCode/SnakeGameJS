"use strict";
// A simple bot that plays the demo snake behind the menu.

function aiSteer() {
  if (!S.food) return;
  const n = S.size;
  const head = S.snake[0];
  const blocked = new Set([...S.snake.slice(0, -1), ...S.rocks].map(cellKey));
  const wrap = (x, y) => (S.wrap ? [(x + n) % n, (y + n) % n] : [x, y]);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const options = [];

  for (const d of Object.values(DIRS)) {
    if (d.x === -S.dir.x && d.y === -S.dir.y) continue;
    const [x, y] = wrap(head.x + d.x, head.y + d.y);
    if (!inside(x, y) || blocked.has(x + "," + y)) continue;
    // Avoid moves into pockets smaller than the snake.
    const space = flood(x, y, blocked, S.snake.length + 2, wrap, inside);
    const dist = Math.abs(x - S.food.x) + Math.abs(y - S.food.y);
    options.push({ d, score: (space > S.snake.length ? 0 : 1000 - space) + dist + Math.random() * 0.5 });
  }
  if (options.length) {
    options.sort((a, b) => a.score - b.score);
    S.queue = [options[0].d];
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
