"use strict";
// Shared drawing: canvas size, smooth movement, particles, food and faces.

let particles = [];
let shake = 0;

function resizeCanvas() {
  const box = $("#frame").getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.max(200, Math.round(box.width * dpr));
  if (cv.width !== size) cv.width = cv.height = size;
}

// How far (0 to 1) the snake is between its last cell and the next one.
function stepProgress(now) {
  if (!S || !S.running || S.paused || !data.custom.smooth) return 1;
  return Math.max(0, Math.min(1, (now - S.lastStep) / delay()));
}

// Position of segment i of snake s, slid between cells for smooth movement.
function lerpPos(s, i, t) {
  const c = s.body[i];
  const p = s.prev[i];
  if (!p || t >= 1 || Math.abs(c.x - p.x) + Math.abs(c.y - p.y) > 1) return { x: c.x, y: c.y };
  return { x: p.x + (c.x - p.x) * t, y: p.y + (c.y - p.y) * t };
}

function cellToScreen(cell) {
  return data.custom.view === "3d" ? R3D.cell(cell) : R2D.cellCenter(cell);
}

function burst(cell, color, count = 14) {
  if (!data.custom.particles) return;
  const p = cellToScreen(cell);
  const k = cv.width / 500;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: p.x, y: p.y,
      vx: (Math.random() - 0.5) * 6 * k,
      vy: (Math.random() - 0.5) * 6 * k,
      life: 1, decay: 0.03 + Math.random() * 0.02,
      c: color, size: 4 * k, shape: "square",
    });
  }
}

const TRAIL_STYLES = {
  sparkle: { colors: ["#fff6a8", "#ffffff", "#ffd84d"], shape: "square", rise: 0, size: 3 },
  fire: { colors: ["#ff9a3c", "#ff5a1f", "#ffd35c"], shape: "circle", rise: -1.4, size: 5 },
  bubbles: { colors: ["#8fe9ff", "#c4f4ff"], shape: "ring", rise: -0.7, size: 4 },
  hearts: { colors: ["#ff5c9a", "#ff8fc0"], shape: "text", ch: "♥", rise: -0.8, size: 4 },
};

function emitTrail(cell) {
  const style = TRAIL_STYLES[data.custom.trail];
  if (!style || !data.custom.particles) return;
  const p = cellToScreen(cell);
  const k = cv.width / 500;
  for (let i = 0; i < 2; i++) {
    particles.push({
      x: p.x + (Math.random() - 0.5) * 10 * k,
      y: p.y + (Math.random() - 0.5) * 10 * k,
      vx: (Math.random() - 0.5) * 0.8 * k,
      vy: (style.rise + (Math.random() - 0.5) * 0.6) * k,
      life: 1, decay: 0.025 + Math.random() * 0.02,
      c: style.colors[rand(style.colors.length)],
      size: style.size * k, shape: style.shape, ch: style.ch,
    });
  }
}

function drawParticles() {
  particles = particles.filter((p) => (p.life -= p.decay) > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    ctx.globalAlpha = p.life;
    ctx.fillStyle = ctx.strokeStyle = p.c;
    if (p.shape === "ring") {
      ctx.lineWidth = p.size * 0.35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === "circle") {
      circ(p.x, p.y, p.size * p.life + 0.5);
    } else if (p.shape === "text") {
      ctx.font = `${p.size * 3}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.ch, p.x, p.y);
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

function circ(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

function drawEmoji(ch, x, y, size) {
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(ch, x, y);
}

// Each letter is one pixel of the classic apple.
const PIXEL_APPLE = [".....gg.", "....gg..", "...g....", ".rr.rr..", "rhrrrrd.", "rrrrrrd.", ".rrrrd..", "..dd.d.."];
const PIXEL_APPLE_COLORS = { g: "#91df93", r: "#ff437c", h: "#ffd5e5", d: "#bb2657" };

function drawFoodAt(cx, cy, size, now) {
  const bob = Math.sin(now / 250) * size * 0.05;
  const food = data.custom.food;
  if (food !== "apple") return drawEmoji(food, cx, cy + bob + size * 0.05, size * 0.9);
  const px = size / 8;
  const x0 = cx - size / 2 + px * 0.5;
  const y0 = cy - size / 2 + bob;
  PIXEL_APPLE.forEach((row, ry) => {
    for (let rx = 0; rx < 8; rx++) {
      if (row[rx] === ".") continue;
      ctx.fillStyle = PIXEL_APPLE_COLORS[row[rx]];
      ctx.fillRect(x0 + rx * px, y0 + ry * px, Math.ceil(px), Math.ceil(px));
    }
  });
}

// Draws snake s's eyes at two screen points. k is the size of one cell in pixels.
function drawEyes(s, eyes, k, now) {
  const style = s.look.eyes;
  const dark = "#141019";
  ctx.fillStyle = ctx.strokeStyle = dark;
  ctx.lineWidth = k * 0.06;
  ctx.lineCap = "round";
  const sorted = [...eyes].sort((a, b) => a.x - b.x);

  if (!s.alive) {
    const r = k * 0.08;
    for (const e of eyes) {
      ctx.beginPath();
      ctx.moveTo(e.x - r, e.y - r); ctx.lineTo(e.x + r, e.y + r);
      ctx.moveTo(e.x + r, e.y - r); ctx.lineTo(e.x - r, e.y + r);
      ctx.stroke();
    }
    return;
  }
  if (style === "cute") {
    for (const e of eyes) {
      ctx.fillStyle = "#fff"; circ(e.x, e.y, k * 0.13);
      ctx.fillStyle = dark; circ(e.x, e.y + k * 0.02, k * 0.08);
      ctx.fillStyle = "#fff"; circ(e.x - k * 0.03, e.y - k * 0.02, k * 0.03);
    }
  } else if (style === "cool") {
    ctx.lineWidth = k * 0.2;
    ctx.beginPath();
    ctx.moveTo(eyes[0].x, eyes[0].y);
    ctx.lineTo(eyes[1].x, eyes[1].y);
    ctx.stroke();
    for (const e of eyes) circ(e.x, e.y, k * 0.12);
    ctx.fillStyle = "#ffffffaa";
    circ(sorted[0].x - k * 0.04, sorted[0].y - k * 0.04, k * 0.03);
  } else if (style === "sleepy") {
    for (const e of eyes) {
      ctx.beginPath();
      ctx.moveTo(e.x - k * 0.09, e.y); ctx.lineTo(e.x + k * 0.09, e.y);
      ctx.stroke();
    }
    const mid = { x: (eyes[0].x + eyes[1].x) / 2, y: (eyes[0].y + eyes[1].y) / 2 };
    const t = (now / 1500) % 1;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${k * 0.45}px sans-serif`;
    ctx.fillText("z", mid.x + k * (0.3 + t * 0.3), mid.y - k * (0.4 + t * 0.6));
    ctx.globalAlpha = 1;
  } else {
    for (const e of eyes) circ(e.x, e.y, k * 0.085);
    if (style === "angry") {
      sorted.forEach((e, i) => {
        const s = i ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(e.x + s * k * 0.13, e.y - k * 0.2);
        ctx.lineTo(e.x - s * k * 0.05, e.y - k * 0.1);
        ctx.stroke();
      });
    }
  }
}

// Name tag above a snake's head in multiplayer.
function drawName(s, x, y, k) {
  if (!isMulti()) return;
  ctx.font = `800 ${Math.max(10, k * 0.42)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.lineWidth = Math.max(2, k * 0.1);
  ctx.strokeStyle = "rgba(0,0,0,.75)";
  ctx.strokeText(s.look.name, x, y);
  ctx.fillStyle = s.look.rainbow ? "#fff" : s.look.head;
  ctx.fillText(s.look.name, x, y);
}

function render(now) {
  resizeCanvas();
  const W = cv.width;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, W);
  if (!S) return;
  const t = stepProgress(now);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake *= 0.88;
    if (shake < 0.4) shake = 0;
  }
  if (data.custom.view === "3d") R3D.draw(t, now);
  else R2D.draw(t, now);
  drawParticles();
  ctx.restore();
}
