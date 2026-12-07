"use strict";
// The 3D view: a small perspective camera drawn with the 2D canvas.
// World: x goes right, y goes up, z goes toward the camera. Each cell is 1 unit.

const R3D = (() => {
  let cam = [0, 10, 10];
  let fwd = [0, -0.7, -0.7], right = [1, 0, 0], up = [0, 0.7, -0.7];
  let scale = 1, offX = 0, offY = 0, n = 20, pitch = 1;
  const LIGHT = norm([-0.45, 1, 0.6]);

  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  function yawDegrees(now) {
    return data.custom.yaw + (data.custom.orbit ? now * 0.008 : 0);
  }

  // Camera space, before fitting to the canvas.
  function raw(x, y, z) {
    const d = [x - cam[0], y - cam[1], z - cam[2]];
    const depth = dot(d, fwd);
    return [dot(d, right) / depth, -dot(d, up) / depth, depth];
  }

  // World point to screen point. s is the size of one world unit there.
  function P(x, y, z) {
    const q = raw(x, y, z);
    return { x: q[0] * scale + offX, y: q[1] * scale + offY, z: q[2], s: scale / q[2] };
  }

  function setup(now) {
    n = S.size;
    const W = cv.width;
    pitch = (Math.min(85, Math.max(20, data.custom.pitch)) * Math.PI) / 180;
    const yaw = (yawDegrees(now) * Math.PI) / 180;
    const dist = n * 1.3;
    cam = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
    fwd = norm(cam.map((v) => -v));
    right = norm([-fwd[2], 0, fwd[0]]);
    up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
    // Zoom so the whole board fits the canvas.
    const h = n / 2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const sx of [-h, h]) for (const sz of [-h, h]) for (const sy of [-0.6, 1]) {
      const q = raw(sx, sy, sz);
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]);
      y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    }
    scale = (W * 0.94) / Math.max(x1 - x0, y1 - y0);
    offX = W / 2 - ((x0 + x1) / 2) * scale;
    offY = W / 2 - ((y0 + y1) / 2) * scale;
  }

  function poly(points, fill, stroke) {
    ctx.beginPath();
    points.forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // A shaded box centered on (cx, cz), from height y0 up by h.
  function box(cx, cz, w, d, y0, h, col) {
    const xa = cx - w / 2, xb = cx + w / 2, za = cz - d / 2, zb = cz + d / 2, y1 = y0 + h;
    const faces = [
      [[0, 1, 0], [[xa, y1, za], [xb, y1, za], [xb, y1, zb], [xa, y1, zb]]],
      [[1, 0, 0], [[xb, y0, za], [xb, y1, za], [xb, y1, zb], [xb, y0, zb]]],
      [[-1, 0, 0], [[xa, y0, za], [xa, y1, za], [xa, y1, zb], [xa, y0, zb]]],
      [[0, 0, 1], [[xa, y0, zb], [xb, y0, zb], [xb, y1, zb], [xa, y1, zb]]],
      [[0, 0, -1], [[xa, y0, za], [xb, y0, za], [xb, y1, za], [xa, y1, za]]],
    ];
    for (const [normal, pts] of faces) {
      const toCam = [cam[0] - pts[0][0], cam[1] - pts[0][1], cam[2] - pts[0][2]];
      if (dot(normal, toCam) <= 0) continue; // facing away
      const light = 0.5 + 0.5 * Math.max(0, dot(normal, LIGHT));
      poly(pts, rgb(col, light), "rgba(0,0,0,.2)");
    }
  }

  function shadow(x, z, r) {
    const p = P(x, 0.01, z);
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.s * r, p.s * r * Math.sin(pitch), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function face(s, x, z, top, now) {
    const d = s.dir;
    const eyes = [-1, 1].map((s) => P(x + d.x * 0.18 - d.y * s * 0.2, top + 0.01, z + d.y * 0.18 + d.x * s * 0.2));
    drawEyes(s, eyes, eyes[0].s, now);
    const hat = s.look.hat !== "none";
    const p = P(x, top + 0.3, z);
    if (hat) drawEmoji(s.look.hat, p.x, p.y - p.s * 0.1, p.s * 0.75);
    drawName(s, p.x, p.y - p.s * (hat ? 0.5 : 0.1), p.s);
  }

  function draw(t, now) {
    setup(now);
    const theme = currentTheme();
    const h = n / 2;
    const world = (c) => [c.x - h + 0.5, c.y - h + 0.5];

    // Board slab and floor
    box(0, 0, n, n, -0.6, 0.6, hexRgb(theme.edge));
    poly([[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], theme.a);
    if (data.custom.grid === "checker") {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if ((x + y) % 2) poly([[x - h, 0, y - h], [x + 1 - h, 0, y - h], [x + 1 - h, 0, y + 1 - h], [x - h, 0, y + 1 - h]], theme.b);
        }
      }
    } else if (data.custom.grid === "lines") {
      ctx.strokeStyle = theme.b;
      ctx.lineWidth = Math.max(1, P(0, 0, 0).s * 0.06);
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        let a = P(i - h, 0, -h), b = P(i - h, 0, h);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        a = P(-h, 0, i - h); b = P(h, 0, i - h);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }
    if (S.wrap) {
      ctx.save();
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(now / 300);
      ctx.setLineDash([8, 6]);
      poly([[-h, 0.02, -h], [h, 0.02, -h], [h, 0.02, h], [-h, 0.02, h]], "transparent", data.custom.accent);
      ctx.restore();
    }

    // Everything standing on the board, drawn back to front.
    const things = [];
    for (const r of S.rocks) {
      const [x, z] = world(r);
      things.push([x, z, () => box(x, z, 0.9, 0.9, 0, 0.9, hexRgb(theme.rock))]);
    }
    for (const f of S.foods) {
      const [x, z] = world(f);
      things.push([x, z, () => {
        shadow(x, z, 0.3);
        const p = P(x, 0.5, z);
        drawFoodAt(p.x, p.y, p.s * 0.85, now);
      }]);
    }
    for (const it of S.items) {
      if (it.expires - S.tick < 20 && S.tick % 4 < 2) continue;
      const [x, z] = world(it);
      things.push([x, z, () => {
        shadow(x, z, 0.3);
        const p = P(x, 0.55 + Math.sin(now / 200) * 0.08, z);
        drawEmoji(ITEM_ICONS[it.type], p.x, p.y, p.s * 0.8);
      }]);
    }
    for (const s of S.snakes) {
      const len = s.body.length;
      const ghost = s.power === "ghost";
      for (let i = 0; i < len; i++) {
        const [x, z] = world(lerpPos(s, i, t));
        const head = i === 0;
        const size = head ? 0.86 : s.look.round ? 0.74 : 0.8;
        const height = head ? 0.8 : s.look.round ? 0.6 : 0.68;
        const col = segColor(s.look, i, len, now);
        things.push([x, z, () => {
          if (ghost) ctx.globalAlpha = 0.5;
          box(x, z, size, size, 0, height, col);
          if (head) face(s, x, z, height, now);
          ctx.globalAlpha = 1;
        }]);
      }
    }
    const depth = ([x, z]) => (x - cam[0]) * fwd[0] + (0.4 - cam[1]) * fwd[1] + (z - cam[2]) * fwd[2];
    things.sort((a, b) => depth(b) - depth(a));
    for (const thing of things) thing[2]();
  }

  function cell(c) {
    if (!S) return { x: 0, y: 0 };
    if (n !== S.size) setup(performance.now());
    return P(c.x - n / 2 + 0.5, 0.5, c.y - n / 2 + 0.5);
  }

  return { draw, cell, yawDegrees };
})();
