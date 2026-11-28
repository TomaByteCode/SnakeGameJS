import {
  snakeColor,
  snakeHeadColor,
  snakeBorder,
  foodColor,
  unitSize,
} from "../core/config.js";

// Each letter is one colored pixel. Dots leave the canvas transparent.
const apple = [
  ".....gg.",
  "....gg..",
  "...g....",
  ".rr.rr..",
  "rhrrrrd.",
  "rrrrrrd.",
  ".rrrrd..",
  "..dd.d..",
];

const appleColors = {
  g: "#91df93",
  r: foodColor,
  h: "#ffd5e5",
  d: "#bb2657",
};

export function drawObstacles(ctx, obstacles) {
  for (const obstacle of obstacles) {
    drawSegment(ctx, obstacle, "#665773");
  }
}

export function clearBoard(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
}

export function drawFood(ctx, food) {
  const pixelSize = Math.floor(unitSize / apple.length);
  const offset = Math.floor((unitSize - apple.length * pixelSize) / 2);

  apple.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === ".") return;
      ctx.fillStyle = appleColors[pixel];
      ctx.fillRect(
        food.x + offset + x * pixelSize,
        food.y + offset + y * pixelSize,
        pixelSize,
        pixelSize,
      );
    });
  });
}

export function drawSnake(ctx, snake) {
  snake.slice(1).forEach((part) => drawSegment(ctx, part, snakeColor));
  const [head, neck] = snake;
  drawSegment(ctx, head, snakeHeadColor);
  drawEyes(ctx, head, neck);
}

function drawSegment(ctx, part, color) {
  ctx.beginPath();
  ctx.roundRect(part.x + 2, part.y + 2, unitSize - 4, unitSize - 4, 4);
  ctx.fillStyle = color;
  ctx.strokeStyle = snakeBorder;
  ctx.fill();
  ctx.stroke();
}

function drawEyes(ctx, head, neck) {
  const middle = unitSize / 2;
  const angle = Math.atan2(head.y - neck.y, head.x - neck.x);

  ctx.save();
  ctx.translate(head.x + middle, head.y + middle);
  ctx.rotate(angle);
  ctx.fillStyle = "#21182b";
  ctx.fillRect(3, -6, 4, 4);
  ctx.fillRect(3, 2, 4, 4);
  ctx.restore();
}

export function displayGameOver(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = "#171322e8";
  ctx.fillRect(0, height / 2 - 32, width, 64);
  ctx.font = 'bold 36px "Courier New", monospace';
  ctx.fillStyle = "#fff0fc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Game Over!", width / 2, height / 2);
  ctx.restore();
}
