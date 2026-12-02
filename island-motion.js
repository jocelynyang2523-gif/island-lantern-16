// Coordinates follow the 800 × 1000 illustration so every motion stays registered to the artwork.
(() => {
  "use strict";
  const layer = document.getElementById("island-motion");
  const image = document.querySelector(".island-backdrop");
  const arrangements = document.getElementById("arrangements");
  const ctx = layer.getContext("2d");
  if (!ctx) return;

  const width = layer.width;
  const height = layer.height;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const angles = 16;
  let paws;
  let frame = 0;
  let elapsed = 0;
  let previous = null;

  // Rotate the existing fur and paw pads around the shoulder, with a soft falloff
  // outside the arm. Cache just the small affected patches for the next wave.
  function rigPaw(box, shoulder, pad, radius, reach) {
    const [left, top, w, h] = box;
    const patch = document.createElement("canvas");
    patch.width = w;
    patch.height = h;
    const brush = patch.getContext("2d");
    brush.drawImage(image, left, top, w, h, 0, 0, w, h);
    const pixels = brush.getImageData(0, 0, w, h);
    const weights = new Float32Array(w * h);
    const axisX = pad[0] - shoulder[0], axisY = pad[1] - shoulder[1];
    const length2 = axisX * axisX + axisY * axisY;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x + left - shoulder[0], dy = y + top - shoulder[1];
        const along = Math.max(0, Math.min(1, (dx * axisX + dy * axisY) / length2));
        const distance = Math.hypot(dx - along * axisX, dy - along * axisY);
        const blend = Math.max(0, Math.min(1, (reach - distance) / (reach - radius)));
        weights[y * w + x] = blend * blend * (3 - 2 * blend);
      }
    }

    const poses = new Map([[0, patch]]);
    function pose(step) {
      if (poses.has(step)) return poses.get(step);
      const tile = document.createElement("canvas");
      tile.width = w;
      tile.height = h;
      const pen = tile.getContext("2d");
      const result = pen.createImageData(w, h);
      const source = pixels.data, target = result.data;
      target.set(source);
      const angle = step / angles * .269;
      const sin = Math.sin(angle), cos = Math.cos(angle) - 1;
      for (let y = 0; y < h; y++) {
        const dy = y + top - shoulder[1];
        for (let x = 0; x < w; x++) {
          const i = y * w + x, weight = weights[i];
          if (!weight) continue;
          const dx = x + left - shoulder[0];
          const sx = Math.max(0, Math.min(w - 1.001, x + weight * (cos * dx + sin * dy)));
          const sy = Math.max(0, Math.min(h - 1.001, y + weight * (cos * dy - sin * dx)));
          const ix = Math.floor(sx), iy = Math.floor(sy);
          const u = sx - ix, v = sy - iy;
          const k = (iy * w + ix) * 4, stride = w * 4;
          for (let c = 0; c < 3; c++) {
            const a = source[k + c] + u * (source[k + 4 + c] - source[k + c]);
            const b = source[k + stride + c] + u * (source[k + stride + 4 + c] - source[k + stride + c]);
            target[4 * i + c] = a + v * (b - a);
          }
        }
      }
      pen.putImageData(result, 0, 0);
      poses.set(step, tile);
      return tile;
    }
    return { draw(amount) {
      const step = Math.round(amount * angles);
      if (step) ctx.drawImage(pose(step), left, top);
    }};
  }

  function wave(t, offset, period, duration, swings) {
    const phase = ((t + offset) % period) / duration;
    if (phase >= 1) return 0;
    const fade = Math.min(1, phase * 6, (1 - phase) * 6);
    return fade * fade * (3 - 2 * fade) * Math.sin(phase * tau * swings);
  }

  function shape(color, outline) {
    ctx.beginPath();
    outline();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function swallow(t, delay, scale, skyY) {
    const progress = ((t + delay) % 12.7) / 6.8;
    if (progress >= 1) return;
    const x = -65 + progress * (width + 130);
    const y = skyY + 47 * Math.sin(progress * Math.PI) - 15 * Math.sin(progress * tau);
    const slope = (47 * Math.PI * Math.cos(progress * Math.PI) - 15 * tau * Math.cos(progress * tau)) / (width + 130);
    const beat = t * 3.9 + delay;
    const flap = Math.sin(beat * tau) * (.34 + .66 * Math.max(0, Math.sin(t * 1.9 + delay)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan(slope));
    ctx.scale(scale, scale);
    // Far wing, forked tail, ivory underside, and the near sickle-shaped wing.
    shape("#506b78", () => {
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(-6, -8 - 10 * flap, -17, -13 - 20 * flap);
      ctx.quadraticCurveTo(-14, -4 - 7 * flap, -6, 3);
    });
    shape("#344955", () => {
      ctx.moveTo(14, -2);
      ctx.lineTo(19, -.7);
      ctx.lineTo(13.5, 1.2);
      ctx.quadraticCurveTo(8, 10, -10, 5);
      ctx.lineTo(-27, 12); ctx.lineTo(-19, 4); ctx.lineTo(-29, 5);
      ctx.lineTo(-10, -.5);
      ctx.quadraticCurveTo(-2, -4, 6, -4);
      ctx.quadraticCurveTo(12, -8, 14, -2);
    });
    shape("#e9d9b6", () => {
      ctx.moveTo(9, .5); ctx.quadraticCurveTo(8, 7.7, -8, 4.8);
      ctx.quadraticCurveTo(-2, 5, 4, 1.5);
    });
    shape("#ae694a", () => {
      ctx.moveTo(8, -1); ctx.lineTo(14, -.6); ctx.quadraticCurveTo(11, 4.5, 7, 4); ctx.closePath();
    });
    shape("#283f50", () => {
      ctx.moveTo(3, 0);
      ctx.quadraticCurveTo(-2, -9 - 11 * flap, -23, -18 - 19 * flap);
      ctx.quadraticCurveTo(-16, -4 - 10 * flap, -9, 1 - 3 * flap);
      ctx.quadraticCurveTo(-3, 5, 3, 0);
    });
    ctx.restore();
  }

  const leaves = [
    { time: 1.9, period: 10.9, duration: 6.8, start: [96, 173], travel: [263, 383], size: 1.04, colors: ["#8ca846", "#c4c86a"] },
    { time: 5.1, period: 13.4, duration: 7.2, start: [715, 175], travel: [-263, 400], size: .85, colors: ["#a6ad4b", "#d3c968"] },
    { time: 9.4, period: 12.5, duration: 6.2, start: [58, 358], travel: [218, 256], size: .74, colors: ["#98a94d", "#c7cd77"] },
    { time: 4.3, period: 14.9, duration: 6.9, start: [744, 254], travel: [-226, 394], size: 1.06, colors: ["#b29b4b", "#daba63"] }
  ];

  function driftingLeaf(t, leaf) {
    const age = (t + leaf.time) % leaf.period, p = age / leaf.duration;
    if (p >= 1) return;
    const wind = p * tau + leaf.time;
    const x = leaf.start[0] + p * leaf.travel[0] + 34 * Math.sin(wind * 1.36);
    const y = leaf.start[1] + p * leaf.travel[1] + 12 * Math.sin(wind * 2.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.7 * Math.sin(wind * 2.25) + (leaf.travel[0] > 0 ? .32 : 2.3));
    ctx.scale(leaf.size, leaf.size * (.64 + .31 * Math.sin(wind * 3)));
    ctx.globalAlpha = .95 * Math.min(1, p * 12, (1 - p) * 9);
    shape(leaf.colors[0], () => {
      ctx.moveTo(-10, 1); ctx.quadraticCurveTo(-4, -10, 12, -2);
      ctx.quadraticCurveTo(7, 7, -3, 6); ctx.quadraticCurveTo(-7, 5, -10, 1);
    });
    shape(leaf.colors[1], () => {
      ctx.moveTo(-10, 1); ctx.quadraticCurveTo(-4, -10, 12, -2); ctx.quadraticCurveTo(2, 2.5, -10, 1);
    });
    ctx.beginPath(); ctx.moveTo(-13, 3); ctx.quadraticCurveTo(-4, 0, 6, -.4);
    ctx.strokeStyle = "#6f7c46"; ctx.lineWidth = .9; ctx.stroke();
    ctx.restore();
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (previous !== null) {
      const delta = now - previous;
      if (delta < 32) return;
      elapsed += Math.min(delta, 120) / 1000;
    }
    previous = now;
    ctx.clearRect(0, 0, width, height);
    paws[0].draw(wave(elapsed, .23, 7.55, 3.05, 2.5));
    paws[1].draw(-wave(elapsed, 0, 8.9, 3.6, 2.4));
    swallow(elapsed, .75, .90, 151);
    swallow(elapsed, .16, .65, 125);
    for (const leaf of leaves) driftingLeaf(elapsed, leaf);
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    previous = null;
    if (reduced.matches || document.hidden || !arrangements.hidden || !image.naturalWidth) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    paws ||= [
      rigPaw([65, 465, 190, 204], [190, 610], [133, 531], 29, 65),
      rigPaw([485, 475, 218, 200], [553, 609], [629, 546], 31, 67)
    ];
    frame = requestAnimationFrame(paint);
  }
  image.addEventListener("load", syncPlayback, {once: true});
  document.addEventListener("visibilitychange", syncPlayback);
  new MutationObserver(syncPlayback).observe(arrangements, {attributes: true, attributeFilter: ["hidden"]});
  if (reduced.addEventListener) reduced.addEventListener("change", syncPlayback);
  else reduced.addListener(syncPlayback);
  syncPlayback();
})();
