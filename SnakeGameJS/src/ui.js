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
  const multi = !!S && !S.demo && isMulti();
  document.body.classList.toggle("mp-game", multi);
  if (!S || S.demo) return;
  const m = me();
  if (!m) return;
  $("#scoreText").textContent = m.score;
  $("#levelText").textContent = m.level;
  $("#comboText").textContent = "x" + m.combo;
  $("#lenText").textContent = m.body.length;
  $("#applesText").textContent = m.apples;
  $("#bestText").textContent = multi ? "–" : data.high[hiKey()] || 0;
  const done = m.apples % APPLES_PER_LEVEL;
  $("#progBar").style.width = (done / APPLES_PER_LEVEL) * 100 + "%";
  $("#progText").textContent = `${done} / ${APPLES_PER_LEVEL}`;
  const power = $("#powerText");
  power.hidden = !m.power;
  if (m.power) {
    const secs = Math.max(0, Math.ceil((m.powerUntil - performance.now()) / 1000));
    power.textContent = `${m.power === "slow" ? "🐢 Slow-mo" : "👻 Ghost"} ${secs}s`;
  }
  if (multi) {
    $("#mpBoard").innerHTML = S.snakes
      .map((s) => `<span class="chip${s.alive ? "" : " dead"}"><i class="dot" style="background:${s.look.rainbow ? "#fff" : s.look.body}"></i>${esc(s.look.name)} <b>${s.score}</b></span>`)
      .join("");
  }
  checkAch();
}

// What achievements look at: your snake plus the game settings.
function achState() {
  const m = me();
  return { ...m, snake: m.body, diff: S.diff, mode: S.mode, kind: S.kind, won: S.won, count: S.snakes.length };
}

function checkAch() {
  if (!S || S.demo || S.remote || !me()) return;
  const state = achState();
  for (const [id, name, test] of ACHIEVEMENTS) {
    if (!data.ach.includes(id) && test(state)) {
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
    ["Multiplayer wins", data.stats.wins || 0],
    ["Best score", Math.max(0, ...Object.values(data.high))],
    ["Arena best length", data.arenaBest || 0],
    ["Coins", data.coins],
  ];
  $("#lifeStats").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
}
