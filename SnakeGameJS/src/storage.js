"use strict";
// Saves coins, unlocks, high scores and customization in the browser.

const SAVE_KEY = "snakeGameSave";
let storageOk = true;

const DEFAULT_CUSTOM = {
  name: "Sneky",
  view: "2d",
  pitch: 55,
  yaw: 0,
  orbit: false,
  body: "#5ee7b0",
  head: "#c9ffe9",
  pattern: "solid",
  eyes: "normal",
  hat: "none",
  food: "apple",
  trail: "none",
  grid: "checker",
  accent: "#ff6fb5",
  control: "dpad",
  padSize: "m",
  vibrate: true,
  smooth: true,
  particles: true,
  shake: true,
};

function freshSave() {
  return {
    coins: 0,
    skins: ["lilac", "custom"],
    themes: ["classic"],
    skin: "lilac",
    theme: "classic",
    high: {},
    arenaBest: 0,
    ach: [],
    muted: false,
    board: {},
    share: false,
    last: { diff: "normal", map: "classic", mode: "normal", players: "solo", bots: 2, onlineGame: "classic" },
    stats: { games: 0, apples: 0, wins: 0 },
    custom: { ...DEFAULT_CUSTOM },
  };
}

function loadSave() {
  const d = freshSave();
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    Object.assign(d, s);
    d.custom = { ...DEFAULT_CUSTOM, ...(s.custom || {}) };
    d.stats = { games: 0, apples: 0, ...(s.stats || {}) };
    d.last = { ...freshSave().last, ...(s.last || {}) };
    // Carry over coins and high score from the very first version of the game.
    const oldWallet = JSON.parse(localStorage.getItem("snakeGameWallet") || "null");
    const oldHigh = Number(localStorage.getItem("snakeGameHighScore")) || 0;
    if (!s.coins && oldWallet?.coins) {
      d.coins = oldWallet.coins;
      d.themes = [...new Set(["classic", ...(oldWallet.owned || [])])];
    }
    if (oldHigh && !d.high.any) d.high.any = oldHigh;
  } catch {
    storageOk = false;
  }
  if (!Number.isSafeInteger(d.coins) || d.coins < 0) d.coins = 0;
  for (const id of ["lilac", "custom"]) if (!d.skins.includes(id)) d.skins.push(id);
  if (!d.themes.includes("classic")) d.themes.push("classic");
  if (!SKINS.some((s) => s.id === d.skin)) d.skin = "lilac";
  if (!THEMES.some((t) => t.id === d.theme)) d.theme = "classic";
  if (!d.board || typeof d.board !== "object" || Array.isArray(d.board)) d.board = {};
  d.share = d.share === true;
  if (!PLAYER_KINDS[d.last.players]) d.last.players = "solo";
  d.last.bots = Math.min(3, Math.max(1, Number(d.last.bots) || 2));
  if (d.last.onlineGame !== "arena") d.last.onlineGame = "classic";
  return d;
}

const data = loadSave();

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    storageOk = false;
  }
}
