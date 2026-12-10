"use strict";
// Keyboard, swipe, tap, d-pad and button controls.

const WASD = { KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right" };
const ARROWS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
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
  if (arenaKey(e, true)) return;
  if (!isPlaying()) {
    if (e.code === "Enter" && !e.target.matches("button")) {
      e.preventDefault();
      startGame();
    }
    return;
  }
  const local2 = S && S.kind === "local2";
  if (WASD[e.code] || ARROWS[e.code]) {
    e.preventDefault();
    // In 2-player mode WASD is player 1 and the arrows are player 2.
    const player = local2 && ARROWS[e.code] ? "p2" : "p1";
    turn(screenToGrid(WASD[e.code] || ARROWS[e.code]), player);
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

// Swipe on the board, or tap the left/right half in tap mode.
// In 2-player mode the left half is player 1 and the right half is player 2.
const stage = $("#frame");
const touches = new Map();
const touchPlayer = (x) => {
  if (!S || S.kind !== "local2") return "p1";
  const box = stage.getBoundingClientRect();
  return x < box.left + box.width / 2 ? "p1" : "p2";
};
const tapMode = () => data.custom.control === "tap" && !(S && S.kind === "local2");

stage.addEventListener("touchstart", (e) => {
  if (!isPlaying() || e.target.closest("button")) return;
  for (const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY, moved: false, player: touchPlayer(t.clientX) });
}, { passive: true });

stage.addEventListener("touchmove", (e) => {
  if (!touches.size) return;
  e.preventDefault();
  if (tapMode()) return;
  for (const t of e.changedTouches) {
    const start = touches.get(t.identifier);
    if (!start) continue;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
      turn(screenToGrid(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"), start.player);
      buzz(8);
      touches.set(t.identifier, { ...start, x: t.clientX, y: t.clientY, moved: true });
    }
  }
}, { passive: false });

function endTouch(e) {
  for (const t of e.changedTouches) {
    const start = touches.get(t.identifier);
    touches.delete(t.identifier);
    if (start && !start.moved && tapMode()) {
      const box = stage.getBoundingClientRect();
      turnRelative(start.x < box.left + box.width / 2 ? "left" : "right");
      buzz(8);
    }
  }
}
stage.addEventListener("touchend", endTouch);
stage.addEventListener("touchcancel", endTouch);

$$("[data-dir]").forEach((b) => {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    turn(screenToGrid(b.dataset.dir), b.closest("[data-player]").dataset.player);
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
    if (tab.dataset.tab === "ranks") { syncBoardFilters(); renderBoard(); }
    sfx.click();
  });
});

$("#startBtn").addEventListener("click", () => startGame());
$("#homeBtn").addEventListener("click", () => toMenu());
$("#pauseBtn").addEventListener("click", () => togglePause());
$("#viewBtn").addEventListener("click", () => toggleView());
$("#map").addEventListener("input", () => { if (!isPlaying()) newGame(true); });
$("#mode").addEventListener("input", () => { data.last.mode = $("#mode").value; persist(); });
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
  if (document.hidden && A) arenaPause(true);
  else if (document.hidden && S && S.running && !S.paused && !S.demo && S.kind !== "online") togglePause(true);
});
