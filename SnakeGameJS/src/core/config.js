export const snakeColor = "#be91dd";
export const snakeHeadColor = "#e4b9f5";
export const snakeBorder = "#8f6aab";
export const foodColor = "#ff437c";
export const unitSize = 25;
export const applesPerLevel = 5;

// Milliseconds between moves. Lower values make the snake faster.
export const difficulties = {
  veryEasy: 150,
  easy: 105,
  normal: 75,
  hard: 55,
  veryHard: 40,
};

// Obstacle positions are in grid cells.
export const maps = {
  classic: { size: 20, obstacles: [] },
  compact: { size: 16, obstacles: [] },
  pillars: {
    size: 24,
    obstacles: [
      [7, 7], [7, 8], [7, 9], [7, 10],
      [16, 13], [16, 14], [16, 15], [16, 16],
    ],
  },
};
