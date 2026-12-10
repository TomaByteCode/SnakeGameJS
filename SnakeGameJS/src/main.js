"use strict";
// Starts everything and runs the frame loop.

function startGame() {
  if (data.last.players === "online") {
    if (Net.role === "host") netStartGame();
    else toast(Net.role === "guest" ? "Waiting for the host to start" : "Create or join a room first");
    return;
  }
  document.body.classList.add("playing");
  if (data.last.players === "arena") arenaStart();
  else newGame();
  window.scrollTo(0, 0);
  $("#startBtn").blur();
}

function toMenu() {
  // Leaving an online game: the host keeps the room open, a guest leaves it.
  if ((S && S.kind === "online" && !S.demo) || (A && (A.online || A.remote))) {
    if (Net.role === "host") netBroadcast({ t: "menu" });
    else leaveRoom();
  }
  document.body.classList.remove("playing");
  if (data.last.players === "arena") arenaStart(true);
  else {
    arenaStop();
    newGame(true);
  }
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
  if (A) {
    arenaFrame(now);
    requestAnimationFrame(frame);
    return;
  }
  if (S && S.running && !S.paused && !S.remote) {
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
setupBoard();
applyCustom();
refreshAll();
if (!document.fullscreenEnabled) $("#fsBtn").hidden = true;
matchMedia("(pointer: coarse)").addEventListener?.("change", applyCustom);
newGame(true);
syncMenuDemo();
requestAnimationFrame(frame);
