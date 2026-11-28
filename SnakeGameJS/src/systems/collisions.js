export function ateFood(head, food) {
  return head.x === food.x && head.y === food.y;
}

export function hitObstacle(head, obstacles) {
  return obstacles.some((obstacle) => ateFood(head, obstacle));
}

export function hitWallOrSelf(snake, width, height) {
  const head = snake[0];
  if (head.x < 0 || head.x >= width || head.y < 0 || head.y >= height) {
    return true;
  }
  return snake.slice(1).some((part) => part.x === head.x && part.y === head.y);
}
