"use strict";
// Score display, the board overlay and achievements.

function showOverlay(title, html, buttons = []) {
  $("#ovTitle").textContent = title;
  $("#ovText").innerHTML = html;
  const box = $("#ovBtns");
  box.replaceChildren();
  buttons.forEach(([label, action], i) => {
    const b = document.createElement("button");
    b.textContent = label;
    if (i === 0) b.className = "primary";
    b.addEventListener("click", () => { b.blur(); action(); });
    box.append(b);
  });
  $("#overlay").hidden = false;
  box.firstChild?.focus({ preventScroll: true });
}

function hideOverlay() {
  $("#overlay").hidden = true;
}

function updateUI() {
  $("#coinText").textContent = data.coins;
  $("#highText").textContent = Math.max(0, ...Object.values(data.high));
  if (!S || S.demo) return;
  $("#scoreText").textContent = S.score;
  $("#levelText").textContent = S.level;
  $("#comboText").textContent = "x" + S.combo;
  $("#lenText").textContent = S.snake.length;
  $("#applesText").textContent = S.apples;
  $("#bestText").textContent = data.high[hiKey()] || 0;
  const done = S.apples % APPLES_PER_LEVEL;
  $("#progBar").style.width = (done / APPLES_PER_LEVEL) * 100 + "%";
  $("#progText").textContent = `${done} / ${APPLES_PER_LEVEL}`;
  const power = $("#powerText");
  power.hidden = !S.power;
  if (S.power) {
    const secs = Math.max(0, Math.ceil((S.powerUntil - performance.now()) / 1000));
    power.textContent = `${S.power === "slow" ? "🐢 Slow-mo" : "👻 Ghost"} ${secs}s`;
  }
  checkAch();
}

function checkAch() {
  if (!S || S.demo) return;
  for (const [id, name, test] of ACHIEVEMENTS) {
    if (!data.ach.includes(id) && test(S)) {
      data.ach.push(id);
      persist();
      toast("🏆 " + name);
      beep(990, 0.2, "triangle");
      renderTrophies();
    }
  }
}

function renderTrophies() {
  const list = $("#achList");
  list.replaceChildren();
  for (const [id, name] of ACHIEVEMENTS) {
    const li = document.createElement("li");
    const got = data.ach.includes(id);
    li.textContent = (got ? "✅ " : "🔒 ") + name;
    li.classList.toggle("got", got);
    list.append(li);
  }
  $("#achCount").textContent = `${data.ach.length}/${ACHIEVEMENTS.length}`;
  const rows = [
    ["Games played", data.stats.games],
    ["Food eaten", data.stats.apples],
    ["Best score", Math.max(0, ...Object.values(data.high))],
    ["Coins", data.coins],
  ];
  $("#lifeStats").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
}
