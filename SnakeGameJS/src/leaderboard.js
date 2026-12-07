"use strict";
// Leaderboards: a top 10 saved on this device, plus an optional global one (Supabase).

const BOARD_SIZE = 10;
const globalReady = () => /^https:\/\/[\w.-]+$/.test(LEADERBOARD.url) && LEADERBOARD.anonKey.length > 20;

let boardScope = "local";

// ---------- Local ----------

// Saves a finished solo run. Returns its place (1 = best) or 0 if it didn't make the top 10.
function recordScore(key, score) {
  if (!(score > 0)) return 0;
  const list = (data.board[key] ||= []);
  const entry = { name: (data.custom.name || "Snek").slice(0, 16), score, date: Date.now() };
  list.push(entry);
  list.sort((a, b) => b.score - a.score || a.date - b.date);
  list.length = Math.min(list.length, BOARD_SIZE);
  persist();
  const place = list.indexOf(entry) + 1;
  if (data.share && globalReady()) submitGlobal(key, entry);
  return place;
}

// ---------- Global ----------

function globalFetch(path, options = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  return fetch(LEADERBOARD.url + "/rest/v1/scores" + path, {
    ...options,
    signal: ctl.signal,
    headers: {
      apikey: LEADERBOARD.anonKey,
      Authorization: "Bearer " + LEADERBOARD.anonKey,
      "Content-Type": "application/json",
      ...options.headers,
    },
  }).finally(() => clearTimeout(timer));
}

async function submitGlobal(key, entry) {
  const [diff, map, mode] = key.split("/");
  try {
    const res = await globalFetch("", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ name: entry.name, score: entry.score, diff, map, mode }),
    });
    if (res.ok) toast("🌍 Score posted to the global board");
  } catch {
    // Posting is best-effort; the local board already has the score.
  }
}

async function loadGlobal(key) {
  const [diff, map, mode] = key.split("/");
  const q = `?select=name,score&diff=eq.${diff}&map=eq.${map}&mode=eq.${mode}&order=score.desc,created_at.asc&limit=${BOARD_SIZE}`;
  const res = await globalFetch(q);
  if (!res.ok) throw new Error("bad response");
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((r) => ({ name: String(r.name || "?").slice(0, 16), score: Number(r.score) || 0 }));
}

// ---------- The Ranks tab ----------

const boardKey = () => `${$("#bdDiff").value}/${$("#bdMap").value}/${$("#bdMode").value}`;

async function renderBoard() {
  const key = boardKey();
  const list = $("#boardList");
  const status = $("#boardStatus");
  $("#shareRow").hidden = !globalReady();
  status.textContent = "";
  let rows;
  if (boardScope === "global") {
    if (!globalReady()) {
      list.replaceChildren();
      status.textContent = "The global board isn't set up yet. The README explains how to turn it on.";
      return;
    }
    list.replaceChildren();
    status.textContent = "Loading…";
    try {
      rows = await loadGlobal(key);
    } catch {
      if (key === boardKey() && boardScope === "global") status.textContent = "Couldn't reach the global board. Try again later.";
      return;
    }
    if (key !== boardKey() || boardScope !== "global") return; // the player changed the filter meanwhile
    status.textContent = "";
  } else {
    rows = data.board[key] || [];
  }
  const you = (data.custom.name || "Snek").slice(0, 16);
  list.replaceChildren(...rows.map((r, i) => {
    const li = document.createElement("li");
    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = ["🥇", "🥈", "🥉"][i] || i + 1;
    const name = document.createElement("span");
    name.className = "who";
    name.textContent = r.name;
    const score = document.createElement("b");
    score.textContent = r.score;
    li.classList.toggle("me", r.name === you);
    li.append(rank, name, score);
    return li;
  }));
  if (!rows.length) status.textContent = boardScope === "global" ? "No scores here yet. Be the first!" : "No scores yet. Go play!";
}

function setupBoard() {
  fillSelect($("#bdDiff"), SPEED_NAMES);
  fillSelect($("#bdMap"), Object.fromEntries(Object.entries(MAPS).map(([k, m]) => [k, m.name])));
  fillSelect($("#bdMode"), MODES);
  syncBoardFilters();
  $$("#boardScope button").forEach((b) => b.addEventListener("click", () => {
    boardScope = b.dataset.v;
    $$("#boardScope button").forEach((x) => x.classList.toggle("on", x === b));
    renderBoard();
  }));
  $$("#bdDiff, #bdMap, #bdMode").forEach((el) => el.addEventListener("input", renderBoard));
  $("#shareScores").checked = !!data.share;
  $("#shareScores").addEventListener("change", (e) => { data.share = e.target.checked; persist(); });
  $("#clearBoard").addEventListener("click", () => {
    if (!confirm("Delete all your saved scores on this device?")) return;
    data.board = {};
    persist();
    renderBoard();
  });
}

// Start the filters on whatever the player last played.
function syncBoardFilters() {
  $("#bdDiff").value = data.last.diff;
  $("#bdMap").value = data.last.map;
  $("#bdMode").value = data.last.mode;
}
