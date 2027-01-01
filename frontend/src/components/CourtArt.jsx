import React, { useEffect, useRef } from 'react';

// A halftone engraving based on the Supreme Court of India. The building is painted once in
// greyscale on a hidden canvas, then sampled into ink dots. In dark mode the
// dots show light instead of shadow, so the court looks floodlit.

const W = 1500;
const H = 760;
const DOME_X = 800;

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, v]) => g.addColorStop(at, `rgb(${v},${v},${v})`));
  return g;
}
const grey = (v) => `rgb(${v},${v},${v})`;

function column(ctx, x, top, w, bottom) {
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, 175], [0.3, 252], [0.65, 170], [1, 70]]);
  ctx.fillRect(x, top, w, bottom - top);
  ctx.fillStyle = grey(225);
  ctx.fillRect(x - w * 0.25, top, w * 1.5, 7);
  ctx.fillRect(x - w * 0.25, bottom - 8, w * 1.5, 8);
}

function dome(ctx, cx, base, rx, ry) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.97, base);
  ctx.bezierCurveTo(cx - rx * 1.12, base - ry * 0.62, cx - rx * 0.5, base - ry * 0.98, cx, base - ry);
  ctx.bezierCurveTo(cx + rx * 0.5, base - ry * 0.98, cx + rx * 1.12, base - ry * 0.62, cx + rx * 0.97, base);
  ctx.closePath();
  ctx.clip();
  const g = ctx.createRadialGradient(cx - rx * 0.42, base - ry * 0.66, rx * 0.05, cx - rx * 0.1, base - ry * 0.4, rx * 1.25);
  [[0, 255], [0.3, 222], [0.62, 138], [0.86, 62], [1, 34]].forEach(([s, v]) => g.addColorStop(s, grey(v)));
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx * 1.2, base - ry * 1.1, rx * 2.4, ry * 1.2);
  // Ribs
  ctx.strokeStyle = 'rgba(20,20,20,.34)';
  ctx.lineWidth = Math.max(1.5, rx * 0.014);
  for (const k of [0.16, 0.38, 0.58, 0.76, 0.9]) {
    ctx.beginPath();
    ctx.ellipse(cx, base, rx * k * 1.04, ry, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function finial(ctx, cx, y, s) {
  ctx.fillStyle = grad(ctx, cx - 16 * s, 0, cx + 16 * s, 0, [[0, 190], [0.4, 120], [1, 30]]);
  const blob = (dy, rx, ry) => { ctx.beginPath(); ctx.ellipse(cx, y - dy * s, rx * s, ry * s, 0, 0, 7); ctx.fill(); };
  blob(2, 24, 7); blob(13, 11, 9); blob(28, 15, 10); blob(43, 8, 8);
  ctx.beginPath();
  ctx.moveTo(cx - 4 * s, y - 48 * s); ctx.lineTo(cx, y - 88 * s); ctx.lineTo(cx + 4 * s, y - 48 * s);
  ctx.fill();
}

function arches(ctx, x0, x1, top, bottom, n) {
  const pitch = (x1 - x0) / n;
  const w = pitch * 0.66;
  for (let i = 0; i < n; i++) {
    const x = x0 + pitch * i + (pitch - w) / 2;
    ctx.fillStyle = grad(ctx, 0, top, 0, bottom, [[0, 14], [0.7, 48], [1, 88]]);
    ctx.beginPath();
    ctx.moveTo(x, bottom);
    ctx.lineTo(x, top + w * 0.5);
    ctx.arc(x + w / 2, top + w * 0.5, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, bottom);
    ctx.fill();
  }
}

function chhatri(ctx, cx, base, s) {
  ctx.fillStyle = grey(38);
  ctx.fillRect(cx - 30 * s, base - 42 * s, 60 * s, 42 * s);
  for (const dx of [-32, -11, 11, 32]) column(ctx, cx + dx * s - 4 * s, base - 42 * s, 8 * s, base);
  ctx.fillStyle = grey(215);
  ctx.fillRect(cx - 46 * s, base - 50 * s, 92 * s, 9 * s);
  dome(ctx, cx, base - 50 * s, 34 * s, 40 * s);
  finial(ctx, cx, base - 90 * s, 0.42 * s);
}

function paintCourt() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const ground = 668;

  // Wings
  for (const [x0, x1, n] of [[40, 560, 11], [1040, 1560, 11]]) {
    ctx.fillStyle = grad(ctx, x0, 0, x1, 0, [[0, 226], [0.5, 208], [1, 176]]);
    ctx.fillRect(x0, 452, x1 - x0, ground - 452);
    ctx.fillStyle = grey(244); ctx.fillRect(x0 - 10, 440, x1 - x0 + 20, 13);
    ctx.fillStyle = grey(70); ctx.fillRect(x0 - 4, 453, x1 - x0 + 8, 8);
    arches(ctx, x0 + 8, x1 - 8, 492, 640, n);
    ctx.fillStyle = grey(120); ctx.fillRect(x0, 478, x1 - x0, 3);
  }
  chhatri(ctx, 462, 440, 1.2);
  chhatri(ctx, 1138, 440, 1.2);

  // Centre block behind the portico
  ctx.fillStyle = grad(ctx, 540, 0, 1060, 0, [[0, 236], [0.5, 214], [1, 150]]);
  ctx.fillRect(540, 380, 520, ground - 380);
  ctx.fillStyle = grey(250); ctx.fillRect(520, 366, 560, 15);
  ctx.fillStyle = grey(46); ctx.fillRect(532, 381, 536, 10);

  // Drum and dome
  ctx.fillStyle = grad(ctx, 592, 0, 1008, 0, [[0, 190], [0.3, 250], [0.66, 150], [1, 48]]);
  ctx.fillRect(594, 292, 412, 74);
  arches(ctx, 604, 996, 304, 356, 13);
  ctx.fillStyle = grad(ctx, 570, 0, 1030, 0, [[0, 225], [0.3, 255], [1, 96]]);
  ctx.fillRect(572, 278, 456, 15);
  ctx.fillStyle = grey(54); ctx.fillRect(590, 293, 420, 6);
  dome(ctx, DOME_X, 278, 204, 190);
  finial(ctx, DOME_X, 90, 0.95);

  // Portico
  ctx.fillStyle = grad(ctx, 0, 424, 0, ground, [[0, 10], [1, 62]]);
  ctx.fillRect(566, 424, 468, 222);
  for (let i = 0; i < 9; i++) column(ctx, 572 + i * 54.5, 424, 21, 646);
  ctx.fillStyle = grad(ctx, 540, 0, 1060, 0, [[0, 240], [0.4, 250], [1, 165]]);
  ctx.fillRect(552, 402, 496, 22);
  ctx.fillStyle = grey(60); ctx.fillRect(560, 424, 480, 6);

  // Steps
  for (let i = 0; i < 7; i++) {
    const y = 646 + i * 13;
    const spread = 20 + i * 26;
    ctx.fillStyle = grey(236 - i * 6); ctx.fillRect(560 - spread, y, 480 + spread * 2, 8);
    ctx.fillStyle = grey(82); ctx.fillRect(560 - spread, y + 8, 480 + spread * 2, 5);
  }

  // Trees: clustered blobs lit from the left
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [tx, tw, th] of [[70, 130, 150], [455, 90, 84], [1160, 110, 96], [1440, 150, 176]]) {
    for (let i = 0; i < 80; i++) {
      const a = rnd() * Math.PI;
      const d = Math.sqrt(rnd());
      const x = tx + Math.cos(a) * d * tw * 0.62;
      const y = ground - 18 - Math.sin(a) * d * th;
      const r = 9 + rnd() * 15;
      const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 1, x, y, r);
      g.addColorStop(0, grey(150)); g.addColorStop(0.6, grey(66)); g.addColorStop(1, grey(20));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
  }
  return ctx.getImageData(0, 0, W, H).data;
}

let court;

export default function CourtArt({ theme }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    court = court || paintCourt();

    let dots = [];
    let suns = [];
    let size = { w: 0, h: 0 };
    let frame = 0;
    let started = 0;
    let done = false;
    let pointer = null;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--art-ink').trim();
    const sun = css.getPropertyValue('--sun').trim();
    const dark = theme === 'dark';

    const layout = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { w, h };
      const scale = h / H;
      const cell = Math.max(3.4, Math.min(5.2, h / 128));
      // Dome sits right of centre on wide canvases, centred on narrow ones
      const originX = (w > 760 ? w * 0.54 : w * 0.5) - DOME_X * scale;
      const sunX = originX + DOME_X * scale + 74 * scale;
      const sunY = 262 * scale;
      const sunR = 246 * scale;
      dots = []; suns = [];
      let row = 0;
      for (let y = cell / 2; y < h; y += cell * 0.866, row++) {
        for (let x = (row % 2) * cell * 0.5; x < w; x += cell) {
          const sx = Math.round((x - originX) / scale);
          const sy = Math.round(y / scale);
          let alpha = 0;
          let lum = 0;
          if (sx >= 0 && sx < W && sy >= 0 && sy < H) {
            const p = (sy * W + sx) * 4;
            lum = court[p] / 255; alpha = court[p + 3] / 255;
          }
          const edge = Math.min(1, x / (w * 0.16), (w - x) / (w * 0.06) + 0.25);
          const delay = Math.hypot(x - sunX, y - sunY) / Math.hypot(w, h);
          if (alpha > 0.4) {
            const tone = dark ? 0.06 + Math.pow(lum, 1.5) * 0.9 : 0.05 + Math.pow(1 - lum, 0.85) * 0.95;
            const r = cell * 0.6 * Math.sqrt(tone) * edge;
            if (r > 0.35) dots.push({ x, y, r, delay });
          } else {
            const d = Math.hypot(x - sunX, y - sunY);
            if (d < sunR) suns.push({ x, y, r: cell * 0.47 * (1 - Math.max(0, (y - sunY) / sunR) * 0.45), delay: delay * 0.6 });
          }
        }
      }
    };

    const paint = (list, colour, t) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (const d of list) {
        const grow = done ? 1 : Math.max(0, Math.min(1, (t - d.delay * 900) / 420));
        if (!grow) continue;
        let { x, y } = d;
        let r = d.r * (1 - (1 - grow) ** 3);
        if (pointer) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 74 && dist > 0) {
            const push = (1 - dist / 74) ** 2 * 15;
            x += (dx / dist) * push; y += (dy / dist) * push;
            r *= 1 - push / 40;
          }
        }
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 6.2832);
      }
      ctx.fill();
    };

    const draw = (now) => {
      frame = 0;
      started = started || now;
      const t = now - started;
      if (still || t > 1500) done = true;
      ctx.clearRect(0, 0, size.w, size.h);
      paint(suns, sun, t);
      paint(dots, ink, t);
      if (!done) schedule();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };

    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      schedule();
    };
    const leave = () => { pointer = null; schedule(); };

    const observer = new ResizeObserver(() => { layout(); schedule(); });
    observer.observe(canvas);
    if (!still && window.matchMedia('(hover: hover)').matches) {
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerleave', leave);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
    };
  }, [theme]);

  return <canvas ref={ref} className="court" role="img" aria-label="Halftone drawing of a domed courthouse, based on the Supreme Court of India" />;
}
