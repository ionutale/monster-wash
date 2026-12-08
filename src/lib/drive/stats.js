// Per-vehicle handling for Monster Drive. The four 1-5 values are the
// readable character sheet; the derived numbers are what physics uses.

export const DRIVE_CONSTANTS = Object.freeze({
  maxSpeedBase: 60,
  maxSpeedPerTop: 20,
  maxSpeedMultiplier: 2.5,
  accelBase: 80,
  accelPerPoint: 35,
  brakeBase: 160,
  brakePerPoint: 45,
  weightBase: 0.8,
  weightPerPoint: 0.12,
  gravity: 900
});

export const DRIVE_STATS = Object.freeze({
  grumble: Object.freeze({ topSpeed: 3, acceleration: 4, brake: 3, weight: 4 }),
  spark: Object.freeze({ topSpeed: 3, acceleration: 3, brake: 4, weight: 5 }),
  siren: Object.freeze({ topSpeed: 5, acceleration: 4, brake: 5, weight: 2 }),
  bumble: Object.freeze({ topSpeed: 2, acceleration: 2, brake: 2, weight: 5 }),
  scoop: Object.freeze({ topSpeed: 3, acceleration: 3, brake: 3, weight: 2 }),
  patch: Object.freeze({ topSpeed: 4, acceleration: 4, brake: 3, weight: 3 }),
  sarge: Object.freeze({ topSpeed: 2, acceleration: 3, brake: 3, weight: 5 }),
  rubble: Object.freeze({ topSpeed: 2, acceleration: 2, brake: 4, weight: 5 }),
  taxi: Object.freeze({ topSpeed: 4, acceleration: 5, brake: 4, weight: 2 }),
  rumble: Object.freeze({ topSpeed: 3, acceleration: 2, brake: 3, weight: 5 }),
  splash: Object.freeze({ topSpeed: 3, acceleration: 3, brake: 4, weight: 4 }),
  munch: Object.freeze({ topSpeed: 2, acceleration: 3, brake: 3, weight: 5 }),
  swirl: Object.freeze({ topSpeed: 2, acceleration: 2, brake: 4, weight: 5 }),
  hook: Object.freeze({ topSpeed: 3, acceleration: 4, brake: 4, weight: 4 }),
  clover: Object.freeze({ topSpeed: 4, acceleration: 4, brake: 3, weight: 2 }),
  flurry: Object.freeze({ topSpeed: 3, acceleration: 3, brake: 5, weight: 5 }),
  doze: Object.freeze({ topSpeed: 2, acceleration: 3, brake: 5, weight: 5 }),
  roam: Object.freeze({ topSpeed: 2, acceleration: 3, brake: 4, weight: 4 }),
  lift: Object.freeze({ topSpeed: 2, acceleration: 3, brake: 5, weight: 3 }),
  gulp: Object.freeze({ topSpeed: 2, acceleration: 2, brake: 5, weight: 5 }),
  rev: Object.freeze({ topSpeed: 5, acceleration: 5, brake: 3, weight: 2 })
});

export function driveProfile(id) {
  const stats = DRIVE_STATS[id];
  if (!stats) return null;

  return {
    id,
    ...stats,
    maxSpeed:
      (DRIVE_CONSTANTS.maxSpeedBase + stats.topSpeed * DRIVE_CONSTANTS.maxSpeedPerTop) *
      DRIVE_CONSTANTS.maxSpeedMultiplier,
    accel: DRIVE_CONSTANTS.accelBase + stats.acceleration * DRIVE_CONSTANTS.accelPerPoint,
    brakeForce: DRIVE_CONSTANTS.brakeBase + stats.brake * DRIVE_CONSTANTS.brakePerPoint,
    weightFactor: DRIVE_CONSTANTS.weightBase + stats.weight * DRIVE_CONSTANTS.weightPerPoint
  };
}
