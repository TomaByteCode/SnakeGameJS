export function updateScore(scoreText, score) {
  scoreText.textContent = score;
}
const highScoreKey = "snakeGameHighScore";

export function loadHighScore() {
  try {
    const score = Number(localStorage.getItem(highScoreKey));
    return Number.isInteger(score) && score >= 0 ? score : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score) {
  try {
    localStorage.setItem(highScoreKey, String(score));
  } catch {
    // The game can still run when browser storage is unavailable.
  }
}

