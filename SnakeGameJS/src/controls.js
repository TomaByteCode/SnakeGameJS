"use strict";
// Keyboard, swipe, tap, d-pad and button controls.

const KEYMAP = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};
const ROTATE = { up: "left", left: "down", down: "right", right: "up" };

const isPlaying = () => document.body.classList.contains("playing");

// In 3D the camera can spin, so "up" on screen may be a different grid direction.
function screenToGrid(name) {
  if (data.custom.view !== "3d") return name;
  let turns = ((Math.round(R3D.yawDegrees(performance.now()) / 90) % 4) + 4) % 4;
  while (turns--) name = ROTATE[name];
  return name;
}

addEventListener("keydown", (e) => {
  if (e.target.matches("input, select")) return;
  if (!isPlaying()) {
    if (e.code === "Enter" && !e.target.matches("button")) {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (KEYMAP[e.code]) {
    e.preventDefault();
    turn(screenToGrid(KEYMAP[e.code]));
  } else if (e.code === "Space" || e.code === "KeyP") {
    e.preventDefault();
    if (S.over) newGame();
    else togglePause();
  } else if (e.code === "KeyR") {
    newGame();
  } else if (e.code === "KeyV") {
    toggleView();
  } else if (e.code === "Escape") {
    toMenu();
  }
});

// Swipe anywhere on the board, or tap the left/right half in tap mode.
const stage = $("#frame");
let touch = null;
stage.addEventListener("touchstart", (e) => {
  if (!isPlaying() || e.target.closest("button")) return;
  const t = e.touches[0];
  touch = { x: t.clientX, y: t.clientY, moved: false };
}, { passive: true });

stage.addEventListener("touchmove", (e) => {
  if (!touch) return;
  e.preventDefault();
  if (data.custom.control === "tap") return;
  const t = e.touches[0];
  const dx = t.clientX - touch.x;
  const dy = t.clientY - touch.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
    turn(screenToGrid(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"));
    buzz(8);
    touch = { x: t.clientX, y: t.clientY, moved: true };
  }
}, { passive: false });

stage.addEventListener("touchend", () => {
  if (touch && !touch.moved && data.custom.control === "tap") {
    const box = stage.getBoundingClientRect();
    turnRelative(touch.x < box.left + box.width / 2 ? "left" : "right");
    buzz(8);
  }
  touch = null;
});

$$("[data-dir]").forEach((b) => {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    turn(screenToGrid(b.dataset.dir));
    buzz(8);
  });
});

// Menu tabs
$$(".tabs button").forEach((tab) => {
  tab.addEventListener("click", () => {
    $$(".tabs button").forEach((t) => t.classList.toggle("on", t === tab));
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
    if (tab.dataset.tab === "shop") renderShop();
    if (tab.dataset.tab === "trophies") renderTrophies();
    sfx.click();
  });
});

$("#startBtn").addEventListener("click", () => startGame());
$("#homeBtn").addEventListener("click", () => toMenu());
$("#pauseBtn").addEventListener("click", () => togglePause());
$("#viewBtn").addEventListener("click", () => toggleView());
$("#map").addEventListener("input", () => { if (!isPlaying()) newGame(true); });
$("#muteBtn").addEventListener("click", () => {
  data.muted = !data.muted;
  persist();
  applyCustom();
});
$("#fsBtn").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
});

// Pause when the page is hidden, like switching apps on a phone.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && S && S.running && !S.paused && !S.demo) togglePause(true);
});
