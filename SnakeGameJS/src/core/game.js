import { applesPerLevel, difficulties, maps, unitSize } from "./config.js";
import { createSnake, moveSnake } from "../entities/snake.js";
import { createFood } from "../entities/food.js";
import { changeDirection } from "../systems/controls.js";
import { ateFood, hitObstacle, hitWallOrSelf } from "../systems/collisions.js";
import { clearBoard, drawFood, drawObstacles, drawSnake, displayGameOver } from "../systems/rendering.js";
import { updateScore, loadHighScore, saveHighScore } from "../systems/scoring.js";
import { playAppleSound } from "../systems/sound.js";

export function createGame(gameBoard, scoreText, resetBtn, highScoreText, levelText, onScoreChange = () => {}, onApple = () => {}) {
  const ctx = gameBoard.getContext("2d");
  let boardSize = gameBoard.width;
  let delay = difficulties.normal;
  let obstacles = [];
  let running = false;
  let paused = false;
  let velocity = { x: unitSize, y: 0 };
  let directionChanged = false;
  let snake = createSnake();
  let food;
  let score = 0;
  let level = 1;
  let timer;
  let highScore = loadHighScore();
  updateScore(highScoreText, highScore);

  function start() {
    running = true;
    updateScore(scoreText, score);
    updateScore(levelText, level);
    onScoreChange(score);
    food = createFood(boardSize, snake, obstacles);
    render();
    nextTick();
  }

  function render() {
    clearBoard(ctx, boardSize, boardSize);
    drawObstacles(ctx, obstacles);
    if (food) drawFood(ctx, food);
    drawSnake(ctx, snake);
  }

  function nextTick() {
    if (!running) {
      displayGameOver(ctx, boardSize, boardSize);
      return;
    }
    timer = setTimeout(() => {
      moveSnake(snake, velocity);
      directionChanged = false;
      if (ateFood(snake[0], food)) {
        playAppleSound();
        score += 1;
        onApple();
        updateScore(scoreText, score);
        onScoreChange(score);
        const newLevel = Math.floor(score / applesPerLevel) + 1;
        if (newLevel !== level) {
          level = newLevel;
          updateScore(levelText, level);
        }
        if (score > highScore) {
          highScore = score;
          updateScore(highScoreText, highScore);
          saveHighScore(highScore);
        }
        food = createFood(boardSize, snake, obstacles);
        if (food === null) {
          running = false;
          render();
          displayGameOver(ctx, boardSize, boardSize);
          return;
        }
      } else {
        snake.pop();
      }
      render();
      running = !hitWallOrSelf(snake, boardSize, boardSize) &&
        !hitObstacle(snake[0], obstacles);
      nextTick();
    }, Math.max(25, delay - (level - 1) * 5));
  }

  function stop() {
    clearTimeout(timer);
    running = false;
    paused = false;
  }

  function togglePause() {
    if (!running) return false;
    paused = !paused;
    if (paused) clearTimeout(timer);
    else nextTick();
    return paused;
  }

  function reset() {
    stop();
    score = 0;
    level = 1;
    velocity = { x: unitSize, y: 0 };
    directionChanged = false;
    snake = createSnake();
    start();
  }

  function startWithSettings(difficulty = "normal", mapName = "classic") {
    const map = maps[mapName];
    delay = difficulties[difficulty];
    boardSize = map.size * unitSize;
    obstacles = map.obstacles.map(([x, y]) => ({ x: x * unitSize, y: y * unitSize }));
    gameBoard.width = boardSize;
    gameBoard.height = boardSize;
    gameBoard.parentElement.style.setProperty("--cell-size", `${100 / map.size}%`);
    reset();
  }

  function turn(keyCode) {
    if (!running || paused || directionChanged) return;
    const nextVelocity = changeDirection({ keyCode }, velocity);
    if (nextVelocity.x !== velocity.x || nextVelocity.y !== velocity.y) {
      velocity = nextVelocity;
      directionChanged = true;
    }
  }

  window.addEventListener("keydown", (event) => {
    if (!running || paused) return;
    if (event.key?.startsWith("Arrow")) event.preventDefault();
    turn(event.keyCode);
  });
  resetBtn.addEventListener("click", reset);
  return { start: startWithSettings, stop, togglePause, turn };
}
