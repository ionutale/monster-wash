// The big drive course. Distances are world units; height is elevation (y up).
// Surfaces describe grip and drag for the physics, not the visuals.

export const SURFACES = Object.freeze({
  asphalt: Object.freeze({ grip: 1, drag: 0 }),
  grass: Object.freeze({ grip: 0.92, drag: 0.02 }),
  mud: Object.freeze({ grip: 0.45, drag: 0.9 }),
  ice: Object.freeze({ grip: 0.06, drag: 0.01 }),
  wood: Object.freeze({ grip: 0.95, drag: 0 })
});

const span = (from, to, surface) => Object.freeze({ from, to, surface });

export const MAIN_COURSE = Object.freeze({
  id: 'monster-mile',
  length: 4000,
  finishX: 3960,
  archX: 3920,
  ramp: Object.freeze({ x: 1900, width: 100, height: 35, angle: 22 }),
  surfaces: Object.freeze([
    span(0, 600, 'asphalt'),
    span(600, 1300, 'grass'),
    span(1300, 1900, 'mud'),
    span(1900, 2300, 'grass'),
    span(2300, 2700, 'ice'),
    span(2700, 3700, 'grass'),
    span(3700, 4000, 'asphalt')
  ])
});

export const TEST_COURSE = Object.freeze({
  id: 'test-mile',
  length: 700,
  finishX: 680,
  archX: 660,
  flat: true,
  ramp: Object.freeze({ x: 380, width: 40, height: 0, angle: 0 }),
  surfaces: Object.freeze([
    span(0, 420, 'asphalt'),
    span(420, 520, 'mud'),
    span(520, 620, 'grass'),
    span(620, 660, 'ice'),
    span(660, 700, 'asphalt')
  ])
});
