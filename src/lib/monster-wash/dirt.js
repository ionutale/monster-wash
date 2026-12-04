// Mud splats and brush geometry. Everything here is normalized and pure so
// the canvas layer can redraw the same muddy truck after a resize or replay.

import { makeRng } from '#lib/trainers/rng.js';

const DEFAULT_COUNT = 14;

export function makeSplats(seed, count = DEFAULT_COUNT) {
  const rng = makeRng(seed);
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : DEFAULT_COUNT;
  const splats = [];

  for (let i = 0; i < total; i += 1) {
    const rx = 0.06 + rng() * 0.12;
    splats.push({
      x: 0.08 + rng() * 0.84,
      y: 0.08 + rng() * 0.84,
      rx,
      ry: rx * (0.55 + rng() * 0.4),
      rot: rng() * Math.PI,
      alpha: 0.6 + rng() * 0.32
    });
  }

  return splats;
}

export function brushRadius(truckWidth) {
  return Math.min(56, Math.max(28, (truckWidth * 55) / 1000));
}

export function brushPath(x0, y0, x1, y1, step = 8) {
  const stride = Number.isFinite(step) && step > 0 ? step : 8;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const distance = Math.hypot(dx, dy);

  if (distance === 0) return [{ x: x0, y: y0 }];

  const points = [];
  for (let travelled = 0; travelled < distance; travelled += stride) {
    const t = travelled / distance;
    points.push({ x: x0 + dx * t, y: y0 + dy * t });
  }
  points.push({ x: x1, y: y1 });

  return points;
}
