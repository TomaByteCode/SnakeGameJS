"use strict";
// Game settings, unlockables and customization options.

const APPLES_PER_LEVEL = 5;

// Milliseconds between moves. Lower is faster.
const SPEEDS = { veryEasy: 150, easy: 105, normal: 75, hard: 55, veryHard: 40, insane: 28 };
const SPEED_NAMES = { veryEasy: "Very easy", easy: "Easy", normal: "Normal", hard: "Hard", veryHard: "Very hard", insane: "INSANE lol" };

function buildMaze() {
  const rocks = [];
  for (let i = 4; i < 20; i++) if (i < 10 || i > 13) rocks.push([i, 7], [i, 16]);
  for (let i = 10; i < 14; i++) rocks.push([6, i], [17, i]);
  return rocks;
}

// Rocks are [x, y] grid cells. "random" makes new rocks every game.
const MAPS = {
  classic: { name: "Classic", size: 20, rocks: [] },
  compact: { name: "Compact", size: 16, rocks: [] },
  pillars: { name: "Pillars", size: 24, rocks: [[7, 7], [7, 8], [7, 9], [7, 10], [16, 13], [16, 14], [16, 15], [16, 16]] },
  portal: { name: "Portal (walls wrap)", size: 20, rocks: [], wrap: true },
  maze: { name: "Maze", size: 24, rocks: buildMaze() },
  chaos: { name: "Chaos (random rocks)", size: 22, rocks: "random" },
};

const PLAYER_KINDS = { solo: "Solo", local2: "2P", bots: "Bots", online: "Online", arena: "Arena" };

const MODES = {
  normal: "Normal",
  zen: "Zen – you can't die",
  chill: "Chill – no speed-up",
  banana: "Banana – flipped controls lol",
};

const SKINS = [
  { id: "lilac", name: "Lilac", price: 0, body: "#be91dd", head: "#e4b9f5" },
  { id: "custom", name: "Custom 🎨", price: 0, custom: true },
  { id: "mint", name: "Mint", price: 10, body: "#5ee7b0", head: "#c9ffe9" },
  { id: "ice", name: "Ice", price: 15, body: "#8fd3ff", head: "#e2f5ff" },
  { id: "lava", name: "Lava", price: 20, body: "#ff6a3d", head: "#ffbe5c" },
  { id: "toxic", name: "Toxic", price: 25, body: "#8bff3a", head: "#e1ff9e" },
  { id: "noodle", name: "Noodle lol", price: 30, body: "#f3e3a0", head: "#fff5cc", round: true },
  { id: "gold", name: "Gold drip", price: 40, body: "#f6c945", head: "#fff09a" },
  { id: "rainbow", name: "Rainbow 🌈", price: 60, rainbow: true },
];

const THEMES = [
  { id: "classic", name: "Midnight", price: 0, a: "#1d2033", b: "#242840", rock: "#6b6f8f", edge: "#10121e" },
  { id: "grass", name: "Grass", price: 15, a: "#2f7a3a", b: "#378a43", rock: "#7a6448", edge: "#5b3d22" },
  { id: "ocean", name: "Ocean", price: 15, a: "#12385a", b: "#16426a", rock: "#4d7fa3", edge: "#0a2238" },
  { id: "candy", name: "Candy", price: 20, a: "#ffd1e8", b: "#ffe4f2", rock: "#d77bb0", edge: "#c4588f" },
  { id: "sunset", name: "Sunset", price: 25, a: "#4a2140", b: "#55264a", rock: "#b0606a", edge: "#2a0f24" },
  { id: "neon", name: "Neon", price: 30, a: "#0a0a18", b: "#11112a", rock: "#ff2fd1", edge: "#3a0d4a", glow: true },
  { id: "void", name: "The Void", price: 35, a: "#030304", b: "#09090c", rock: "#2a2a2a", edge: "#000000" },
];

// Customization choices: value -> label.
const EYES = { normal: "Normal", cute: "Cute 🥺", angry: "Angry 😠", cool: "Shades 😎", sleepy: "Sleepy 😴" };
const HATS = { none: "None", "👑": "👑 Crown", "🎩": "🎩 Top hat", "🧢": "🧢 Cap", "🎓": "🎓 Grad cap", "🎀": "🎀 Bow", "🌸": "🌸 Flower" };
const FOODS = { apple: "🍎 Pixel apple", "🍩": "🍩 Donut", "🍕": "🍕 Pizza", "🍔": "🍔 Burger", "🍓": "🍓 Strawberry", "🐭": "🐭 Mouse lol" };
const TRAILS = { none: "None", sparkle: "✨ Sparkles", fire: "🔥 Fire", bubbles: "🫧 Bubbles", hearts: "💖 Hearts" };
const PATTERNS = { solid: "Solid", stripes: "Stripes", fade: "Fade" };
const GRIDS = { checker: "Checker", lines: "Grid lines", plain: "Plain" };
const CONTROLS = { dpad: "D-pad + swipe", swipe: "Swipe only", tap: "Tap left/right to turn" };
const PAD_SIZES = { s: "Small", m: "Medium", l: "Large" };
const ACCENTS = ["#ff6fb5", "#38e1ff", "#a3ff47", "#ffb02e", "#a78bfa", "#ff5c5c"];

const ITEM_ICONS = { gold: "⭐", slow: "🐢", ghost: "👻", scissors: "✂️", bomb: "💣" };

// [id, name, test(state)]
const ACHIEVEMENTS = [
  ["first", "First bite", (s) => s.score >= 1],
  ["ten", "Double digits", (s) => s.score >= 10],
  ["fifty", "Absolute unit (50)", (s) => s.score >= 50],
  ["lvl5", "Level 5", (s) => s.level >= 5],
  ["combo5", "Combo x5", (s) => s.combo >= 5],
  ["gold", "Golden boy", (s) => s.goldEaten >= 1],
  ["bomb", "Ate a bomb lol", (s) => s.bombEaten],
  ["long", "Long boi (30)", (s) => s.snake.length >= 30],
  ["insane", "Survived INSANE to 10", (s) => s.diff === "insane" && s.score >= 10],
  ["banana", "Banana master (10)", (s) => s.mode === "banana" && s.score >= 10],
  ["threeD", "3D enjoyer (10 in 3D)", (s) => data.custom.view === "3d" && s.score >= 10],
  ["drip", "Drip check (play with a hat)", (s) => data.custom.hat !== "none" && s.score >= 1],
  ["winner", "Winner winner (win a multiplayer game)", (s) => s.won],
  ["slayer", "Bot slayer (beat 3 bots)", (s) => s.won && s.kind === "bots" && s.count >= 4],
  // Arena achievements (ids start with "arena"; only Arena games check them)
  ["arena100", "Arena giant (length 100 in Arena)", (s) => s.arenaLen >= 100],
  ["arenaKills", "Snake eater (3 takedowns in one Arena game)", (s) => s.arenaKills >= 3],
];
