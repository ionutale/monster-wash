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

// The eye sits in Grumble's empty windshield. Percentages of the 3:2 truck
// stack; tuned against the approved cutout.
export const EYE_ANCHOR = Object.freeze({ left: 0.385, top: 0.17, width: 0.145 });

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
