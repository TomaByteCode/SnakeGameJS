"use strict";
// Starts everything and runs the frame loop.

function startGame() {
  document.body.classList.add("playing");
  newGame();
  window.scrollTo(0, 0);
  $("#startBtn").blur();
}

function toMenu() {
  document.body.classList.remove("playing");
  newGame(true);
}

function toggleView() {
  data.custom.view = data.custom.view === "3d" ? "2d" : "3d";
  persist();
  applyCustom();
  toast(data.custom.view === "3d" ? "3D mode 🧊" : "2D mode 🟩");
}

function refreshAll() {
  renderOwned();
  renderShop();
  renderTrophies();
  updateUI();
}

// Moves the game forward on time and draws every frame.
function frame(now) {
  if (S && S.running && !S.paused) {
    if (now - S.lastStep > delay() * 4) S.lastStep = now - delay();
    let steps = 0;
    while (S.running && !S.paused && now - S.lastStep >= delay() && steps++ < 5) {
      S.lastStep += delay();
      step();
    }
  }
  render(now);
  requestAnimationFrame(frame);
}

setupCustomize();
applyCustom();
refreshAll();
if (!document.fullscreenEnabled) $("#fsBtn").hidden = true;
matchMedia("(pointer: coarse)").addEventListener?.("change", applyCustom);
newGame(true);
requestAnimationFrame(frame);
