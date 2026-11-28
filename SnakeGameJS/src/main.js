import { createGame } from "./core/game.js";
import { clearBoard, drawFood, drawObstacles, drawSnake } from "./systems/rendering.js";
import { applesPerLevel, maps, unitSize } from "./core/config.js";
import { createEconomy } from "./systems/economy.js";
import { setupShop } from "./systems/shop.js";

const gameBoard = document.querySelector("#gameBoard");
const scoreText = document.querySelector("#scoreText");
const levelText = document.querySelector("#levelText");
const levelProgressText = document.querySelector("#levelProgressText");
const levelProgress = document.querySelector("#levelProgress");
const resetBtn = document.querySelector("#resetBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const highScoreText = document.querySelector("#highScoreText");
const startBtn = document.querySelector("#startBtn");
const menuBtn = document.querySelector("#menuBtn");
const difficultySelect = document.querySelector("#difficulty");
const mapSelect = document.querySelector("#map");
const startScreen = document.querySelector("#startScreen");
const playScreen = document.querySelector("#playScreen");
const preview = document.querySelector("#previewBoard").getContext("2d");

// Draw the menu preview with the same artwork as the live board.
const previewSnake = [
  { x: 5, y: 4 },
  { x: 4, y: 4 },
  { x: 3, y: 4 },
  { x: 2, y: 4 },
  { x: 2, y: 5 },
  { x: 2, y: 6 },
].map(({ x, y }) => ({ x: x * unitSize, y: y * unitSize }));
function updatePreview() {
  const map = maps[mapSelect.value];
  const size = map.size * unitSize;
  preview.canvas.width = size;
  preview.canvas.height = size;
  preview.canvas.parentElement.style.setProperty("--cell-size", `${100 / map.size}%`);
  clearBoard(preview, size, size);
  drawObstacles(preview, map.obstacles.map(([x, y]) => ({
    x: x * unitSize,
    y: y * unitSize,
  })));
  drawSnake(preview, previewSnake);
  drawFood(preview, { x: 7 * unitSize, y: 6 * unitSize });
}

mapSelect.addEventListener("change", updatePreview);
updatePreview();

function updateLevelProgress(score) {
  const apples = score % applesPerLevel;
  levelProgressText.textContent = `${apples} / ${applesPerLevel} apples`;
  levelProgress.max = applesPerLevel;
  levelProgress.value = apples;
}

updateLevelProgress(0);
const economy = createEconomy();
const refreshShop = setupShop(economy);
const game = createGame(gameBoard, scoreText, resetBtn, highScoreText, levelText, updateLevelProgress, () => {
  economy.earnCoin();
  refreshShop();
});

document.querySelectorAll("[data-direction]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    game.turn(Number(button.dataset.direction));
  });
  // Keyboard activation also works for the on-screen buttons.
  button.addEventListener("click", (event) => {
    if (event.detail === 0) game.turn(Number(button.dataset.direction));
  });
});

function resetPauseButton() {
  pauseBtn.textContent = "Pause";
  pauseBtn.setAttribute("aria-pressed", "false");
}

pauseBtn.addEventListener("click", () => {
  const paused = game.togglePause();
  pauseBtn.textContent = paused ? "Resume" : "Pause";
  pauseBtn.setAttribute("aria-pressed", String(paused));
});
resetBtn.addEventListener("click", resetPauseButton);

startBtn.addEventListener("click", () => {
  startScreen.hidden = true;
  playScreen.hidden = false;
  menuBtn.hidden = false;
  resetPauseButton();
  game.start(difficultySelect.value, mapSelect.value);
  resetBtn.focus();
});

menuBtn.addEventListener("click", () => {
  game.stop();
  resetPauseButton();
  playScreen.hidden = true;
  menuBtn.hidden = true;
  startScreen.hidden = false;
  updatePreview();
  difficultySelect.focus();
});
