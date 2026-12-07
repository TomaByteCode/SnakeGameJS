"use strict";
// The flat top-down 2D view.

const R2D = {
  cellSize() {
    return cv.width / S.size;
  },

  cellCenter(c) {
    const cs = this.cellSize();
    return { x: (c.x + 0.5) * cs, y: (c.y + 0.5) * cs };
  },

  draw(t, now) {
    const n = S.size;
    const W = cv.width;
    const cs = this.cellSize();
    const theme = currentTheme();

    // Floor
    ctx.fillStyle = theme.a;
    ctx.fillRect(0, 0, W, W);
    if (data.custom.grid === "checker") {
      ctx.fillStyle = theme.b;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if ((x + y) % 2) ctx.fillRect(Math.floor(x * cs), Math.floor(y * cs), Math.ceil(cs), Math.ceil(cs));
        }
      }
    } else if (data.custom.grid === "lines") {
      ctx.strokeStyle = theme.b;
      ctx.lineWidth = Math.max(1, cs * 0.06);
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, W);
        ctx.moveTo(0, i * cs); ctx.lineTo(W, i * cs);
      }
      ctx.stroke();
    }
    if (S.wrap) {
      ctx.save();
      ctx.strokeStyle = data.custom.accent;
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(now / 300);
      ctx.setLineDash([cs * 0.4, cs * 0.3]);
      ctx.lineWidth = cs * 0.15;
      ctx.strokeRect(0, 0, W, W);
      ctx.restore();
    }

    // Rocks
    for (const r of S.rocks) {
      const x = r.x * cs, y = r.y * cs, p = cs * 0.06;
      ctx.fillStyle = theme.rock;
      if (theme.glow) { ctx.shadowColor = theme.rock; ctx.shadowBlur = cs * 0.5; }
      ctx.beginPath();
      ctx.roundRect(x + p, y + p, cs - 2 * p, cs - 2 * p, cs * 0.18);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,.15)";
      ctx.beginPath();
      ctx.roundRect(x + p * 2, y + p * 2, cs - 4 * p, cs * 0.3, cs * 0.12);
      ctx.fill();
    }

    // Food and power-ups
    for (const f of S.foods) {
      const c = this.cellCenter(f);
      drawFoodAt(c.x, c.y, cs * 0.9, now);
    }
    for (const it of S.items) {
      if (it.expires - S.tick < 20 && S.tick % 4 < 2) continue; // blink before vanishing
      const c = this.cellCenter(it);
      drawEmoji(ITEM_ICONS[it.type], c.x, c.y + Math.sin(now / 200) * cs * 0.06, cs * 0.8);
    }

    for (const s of S.snakes) if (s.body.length) this.snake(s, t, now, cs);
  },

  snake(s, t, now, cs) {
    const n = s.body.length;
    const radius = s.look.round ? cs * 0.45 : cs * 0.24;
    const pad = cs * 0.07;
    ctx.save();
    if (s.power === "ghost") ctx.globalAlpha = 0.45 + 0.15 * Math.sin(now / 120);
    for (let i = n - 1; i >= 0; i--) {
      const p = lerpPos(s, i, t);
      const col = segColor(s.look, i, n, now);
      const x = p.x * cs + pad, y = p.y * cs + pad, w = cs - 2 * pad;
      ctx.fillStyle = rgb(col);
      ctx.beginPath();
      ctx.roundRect(x, y, w, w, radius);
      ctx.fill();
      ctx.strokeStyle = rgb(col, 0.62);
      ctx.lineWidth = Math.max(1, cs * 0.06);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.22)";
      ctx.beginPath();
      ctx.roundRect(x + w * 0.18, y + w * 0.12, w * 0.64, w * 0.2, w * 0.1);
      ctx.fill();
    }

    // Face
    const h = lerpPos(s, 0, t);
    const cx = (h.x + 0.5) * cs, cy = (h.y + 0.5) * cs;
    const d = s.dir;
    if (s.alive && S.tick % 30 < 3) {
      ctx.strokeStyle = "#ff5c8a";
      ctx.lineWidth = cs * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx + d.x * cs * 0.4, cy + d.y * cs * 0.4);
      ctx.lineTo(cx + d.x * cs * 0.65, cy + d.y * cs * 0.65);
      ctx.stroke();
    }
    const eyes = [-1, 1].map((s) => ({
      x: cx + d.x * cs * 0.14 - d.y * s * cs * 0.2,
      y: cy + d.y * cs * 0.14 + d.x * s * cs * 0.2,
    }));
    drawEyes(s, eyes, cs, now);
    ctx.restore();
    const hat = s.look.hat !== "none";
    if (hat) drawEmoji(s.look.hat, cx, cy - cs * 0.42, cs * 0.7);
    drawName(s, cx, cy - cs * (hat ? 0.8 : 0.55), cs);
  },
};
