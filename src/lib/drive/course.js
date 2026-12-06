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

const SEGMENT_LENGTH = 4000;
const SEGMENTS = 5;

const SEGMENT_SPANS = Object.freeze([
  span(0, 600, 'asphalt'),
  span(600, 1300, 'grass'),
  span(1300, 1400, 'mud'),
  span(1400, 2400, 'wood'),
  span(2400, 2700, 'mud'),
  span(2700, 2920, 'grass'),
  span(2920, 3200, 'ice'),
  span(3200, 3700, 'grass'),
  span(3700, 4000, 'asphalt')
]);

const surfaces = [];
for (let lap = 0; lap < SEGMENTS; lap += 1) {
  const finalLap = lap === SEGMENTS - 1;
  for (const section of SEGMENT_SPANS) {
    const surface = section.from === 3700 && !finalLap ? 'grass' : section.surface;
    surfaces.push(
      span(section.from + lap * SEGMENT_LENGTH, section.to + lap * SEGMENT_LENGTH, surface)
    );
  }
}

const bridges = Array.from({ length: SEGMENTS }, (_, lap) =>
  Object.freeze({ x: 1400 + lap * SEGMENT_LENGTH, width: 1000 })
);

const ramps = Array.from({ length: SEGMENTS }, (_, lap) =>
  Object.freeze({
    x: 2700 + lap * SEGMENT_LENGTH,
    width: 100,
    height: 35,
    angle: 22
  })
);

export const MAIN_COURSE = Object.freeze({
  id: 'monster-mile',
  length: SEGMENT_LENGTH * SEGMENTS,
  finishX: SEGMENT_LENGTH * SEGMENTS - 40,
  archX: SEGMENT_LENGTH * SEGMENTS - 80,
  segments: SEGMENTS,
  segmentLength: SEGMENT_LENGTH,
  ramp: ramps[0],
  ramps: Object.freeze(ramps),
  bridges: Object.freeze(bridges),
  surfaces: Object.freeze(surfaces)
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
