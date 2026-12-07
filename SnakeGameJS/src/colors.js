"use strict";
// Color helpers and snake colors. Colors are [r, g, b] arrays.

const rgbCache = {};
function hexRgb(hex) {
  if (rgbCache[hex]) return rgbCache[hex];
  let s = hex.replace("#", "");
  if (s.length === 3) s = [...s].map((c) => c + c).join("");
  const n = parseInt(s, 16);
  return (rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
}

// Turn a color into CSS, optionally darker/lighter (f) and see-through (a).
function rgb(c, f = 1, a = 1) {
  const [r, g, b] = c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return a < 1 ? `rgba(${r},${g},${b},${a})` : `rgb(${r},${g},${b})`;
}

function mix(c1, c2, t) {
  return c1.map((v, i) => v + (c2[i] - v) * t);
}

function hsl(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function currentSkin() {
  return SKINS.find((s) => s.id === data.skin) || SKINS[0];
}

function currentTheme() {
  return THEMES.find((t) => t.id === data.theme) || THEMES[0];
}

// Color of snake segment i (0 = head) out of n, at time `now`.
function segColor(i, n, now) {
  const skin = currentSkin();
  if (skin.rainbow) return hsl((i * 18 + now * 0.12) % 360, 85, i === 0 ? 74 : 62);
  const body = hexRgb(skin.custom ? data.custom.body : skin.body);
  const head = hexRgb(skin.custom ? data.custom.head : skin.head);
  if (i === 0) return head;
  const pattern = data.custom.pattern;
  if (pattern === "stripes") return i % 2 ? body : mix(body, [0, 0, 0], 0.3);
  if (pattern === "fade") return mix(body, [15, 15, 25], Math.min(0.75, (i / Math.max(n, 1)) * 0.85));
  return body;
}
