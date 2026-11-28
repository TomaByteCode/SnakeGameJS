import { unitSize } from "../core/config.js";

export function createFood(boardSize, snake, obstacles) {
  const occupied = new Set(
    [...snake, ...obstacles].map(({ x, y }) => `${x},${y}`),
  );
  const emptyCells = [];

  for (let y = 0; y < boardSize; y += unitSize) {
    for (let x = 0; x < boardSize; x += unitSize) {
      if (!occupied.has(`${x},${y}`)) emptyCells.push({ x, y });
    }
  }

  if (emptyCells.length === 0) return null;
  return emptyCells[Math.floor(Math.random() * emptyCells.length)];
}
