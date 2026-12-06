// Monster Wash steps and timing. Every step is hands-on: the child picks up
// the tool, then rubs it on the truck. Work is measured in truck-widths of
// finger travel, and the idle timeout is the only no-fail fallback.

export const STEPS = Object.freeze([
  Object.freeze({
    id: 'suds', key: 'mwSuds', icon: 'suds', mode: 'soap',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 1, foam: 1
  }),
  Object.freeze({
    id: 'scrub', key: 'mwScrub', icon: 'scrub', mode: 'scrub',
    rub: 6, reducedRub: 3, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0.55, foam: 1
  }),
  Object.freeze({
    id: 'rinse', key: 'mwRinse', icon: 'rinse', mode: 'rinse',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'dry', key: 'mwDry', icon: 'dry', mode: 'dry',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'shine', key: 'mwShine', icon: 'shine', mode: 'polish',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  })
]);

export const HINT_MS = 6000;
export const HINT_REDUCED_MS = 1500;
export const RUB_HINT_MS = 2000;
export const RUB_HINT_REDUCED_MS = 600;

export function rubDistance(step, reduced = false) {
  return reduced ? step.reducedRub : step.rub;
}

export function idleTimeout(step, reduced = false) {
  return reduced ? step.reducedIdleMs : step.idleMs;
}

// Each washable vehicle brings its own painted cutout, silhouette mask, name
// and eye anchor. Anchors are percentages of the 3:2 truck stack and are tuned
// against the approved cutout, so a new vehicle only needs art plus one entry.
const side = (id, eye, wheels, groundOffset = 0.944) => Object.freeze({
  art: `/art/drive/${id}-side.webp`,
  eye: Object.freeze(eye),
  wheels: Object.freeze(wheels.map((wheel) => Object.freeze(wheel))),
  groundOffset
});

export const VEHICLES = Object.freeze([
  Object.freeze({
    id: 'grumble',
    name: 'Grumble',
    label: 'Grumble the monster truck',
    art: '/art/monster-wash/truck.webp',
    mask: '/art/monster-wash/truck-mask.png',
    eye: Object.freeze({ left: 0.385, top: 0.17, width: 0.145 }),
    side: side('grumble', { left: 0.454, top: 0.259, width: 0.17 }, [{ x: 0.259, y: 0.785, size: 0.245 }, { x: 0.726, y: 0.786, size: 0.245 }])
  }),
  Object.freeze({
    id: 'spark',
    name: 'Spark',
    label: 'Spark the monster fire engine',
    art: '/art/monster-wash/spark.webp',
    mask: '/art/monster-wash/spark-mask.png',
    eye: Object.freeze({ left: 0.335, top: 0.17, width: 0.14 }),
    side: side('spark', { left: 0.66, top: 0.22, width: 0.15 }, [{ x: 0.28, y: 0.79, size: 0.23 }, { x: 0.743, y: 0.791, size: 0.23 }])
  }),
  Object.freeze({
    id: 'siren',
    name: 'Siren',
    label: 'Siren the monster police car',
    art: '/art/monster-wash/siren.webp',
    mask: '/art/monster-wash/siren-mask.png',
    eye: Object.freeze({ left: 0.385, top: 0.32, width: 0.13 }),
    side: side('siren', { left: 0.60, top: 0.22, width: 0.16 }, [{ x: 0.218, y: 0.834, size: 0.22 }, { x: 0.789, y: 0.835, size: 0.22 }])
  }),
  Object.freeze({
    id: 'bumble',
    name: 'Bumble',
    label: 'Bumble the monster city bus',
    art: '/art/monster-wash/bumble.webp',
    mask: '/art/monster-wash/bumble-mask.png',
    eye: Object.freeze({ left: 0.20, top: 0.28, width: 0.14 }),
    side: side('bumble', { left: 0.70, top: 0.24, width: 0.14 }, [{ x: 0.212, y: 0.86, size: 0.185 }, { x: 0.765, y: 0.861, size: 0.185 }])
  }),
  Object.freeze({
    id: 'scoop',
    name: 'Scoop',
    label: 'Scoop the monster ice cream truck',
    art: '/art/monster-wash/scoop.webp',
    mask: '/art/monster-wash/scoop-mask.png',
    eye: Object.freeze({ left: 0.29, top: 0.34, width: 0.12 }),
    side: side('scoop', { left: 0.60, top: 0.25, width: 0.15 }, [{ x: 0.304, y: 0.83, size: 0.185 }, { x: 0.725, y: 0.83, size: 0.185 }])
  }),
  Object.freeze({
    id: 'patch',
    name: 'Patch',
    label: 'Patch the monster ambulance',
    art: '/art/monster-wash/patch.webp',
    mask: '/art/monster-wash/patch-mask.png',
    eye: Object.freeze({ left: 0.31, top: 0.26, width: 0.14 }),
    side: side('patch', { left: 0.64, top: 0.24, width: 0.15 }, [{ x: 0.232, y: 0.832, size: 0.205 }, { x: 0.777, y: 0.83, size: 0.205 }])
  }),
  Object.freeze({
    id: 'sarge',
    name: 'Sarge',
    label: 'Sarge the monster army truck',
    art: '/art/monster-wash/sarge.webp',
    mask: '/art/monster-wash/sarge-mask.png',
    eye: Object.freeze({ left: 0.27, top: 0.21, width: 0.14 }),
    side: side('sarge', { left: 0.70, top: 0.22, width: 0.14 }, [{ x: 0.227, y: 0.813, size: 0.21 }, { x: 0.753, y: 0.813, size: 0.21 }])
  }),
  Object.freeze({
    id: 'rubble',
    name: 'Rubble',
    label: 'Rubble the monster dump truck',
    art: '/art/monster-wash/rubble.webp',
    mask: '/art/monster-wash/rubble-mask.png',
    eye: Object.freeze({ left: 0.30, top: 0.22, width: 0.14 }),
    side: side('rubble', { left: 0.64, top: 0.22, width: 0.15 }, [{ x: 0.253, y: 0.802, size: 0.23 }, { x: 0.759, y: 0.805, size: 0.23 }])
  }),
  Object.freeze({
    id: 'taxi',
    name: 'Cabby',
    label: 'Cabby the monster taxi',
    art: '/art/monster-wash/taxi.webp',
    mask: '/art/monster-wash/taxi-mask.png',
    eye: Object.freeze({ left: 0.36, top: 0.20, width: 0.16 }),
    side: side('taxi', { left: 0.55, top: 0.30, width: 0.10 }, [{ x: 0.226, y: 0.749, size: 0.21 }, { x: 0.777, y: 0.754, size: 0.21 }])
  }),
  Object.freeze({
    id: 'rumble',
    name: 'Rumble',
    label: 'Rumble the monster bus',
    art: '/art/monster-wash/rumble.webp',
    mask: '/art/monster-wash/rumble-mask.png',
    eye: Object.freeze({ left: 0.33, top: 0.16, width: 0.18 }),
    side: side('rumble', { left: 0.57, top: 0.28, width: 0.10 }, [{ x: 0.227, y: 0.724, size: 0.25 }, { x: 0.796, y: 0.729, size: 0.25 }])
  })
]);

export function vehicleById(id) {
  return VEHICLES.find((vehicle) => vehicle.id === id) ?? null;
}

const STANDARD_BUDGET = Object.freeze({ foam: 60, water: 80, sparkle: 50, mud: 24 });
const YOUNG_SCALE = 0.6;

// Age 2 gets a quieter field; everyone else gets the full cap. The scenes
// themselves decide how many particles each burst emits.
export function particleBudget(ageLevel) {
  if (ageLevel <= 2) {
    return {
      foam: Math.round(STANDARD_BUDGET.foam * YOUNG_SCALE),
      water: Math.round(STANDARD_BUDGET.water * YOUNG_SCALE),
      sparkle: Math.round(STANDARD_BUDGET.sparkle * YOUNG_SCALE),
      mud: Math.round(STANDARD_BUDGET.mud * YOUNG_SCALE)
    };
  }
  return { ...STANDARD_BUDGET };
}
