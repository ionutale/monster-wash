// Monster Wash timing, steps and effect budgets. The five steps are a fixed
// guided sequence: the child always sees the same order, so the before/after
// reads at a glance. Scrub is the one hands-on step and has no auto duration;
// its 4s contact / 8s cap lives in SCRUB.

export const STEPS = Object.freeze([
  Object.freeze({
    id: 'suds', key: 'mwSuds', icon: 'suds',
    washMs: 2200, reducedMs: 350, dirt: 1, foam: 1
  }),
  Object.freeze({
    id: 'scrub', key: 'mwScrub', icon: 'scrub',
    washMs: 0, reducedMs: 0, dirt: 0.55, foam: 1
  }),
  Object.freeze({
    id: 'rinse', key: 'mwRinse', icon: 'rinse',
    washMs: 2600, reducedMs: 400, dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'dry', key: 'mwDry', icon: 'dry',
    washMs: 2200, reducedMs: 350, dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'shine', key: 'mwShine', icon: 'shine',
    washMs: 1800, reducedMs: 350, dirt: 0, foam: 0
  })
]);

export const SCRUB = Object.freeze({
  contactMs: 4000,
  capMs: 8000,
  reducedContactMs: 600,
  reducedCapMs: 1200
});

export const HINT_MS = 6000;
export const HINT_REDUCED_MS = 1500;
export const SCRUB_HINT_MS = 2000;
export const SCRUB_HINT_REDUCED_MS = 400;

// The eye sits in Grumble's empty windshield. Percentages of the 3:2 truck
// stack; tuned against the approved cutout.
export const EYE_ANCHOR = Object.freeze({ left: 0.385, top: 0.17, width: 0.145 });

const STANDARD_BUDGET = Object.freeze({ foam: 60, water: 80, sparkle: 50, mud: 24 });
const YOUNG_SCALE = 0.6;

export function stepDuration(step, reduced = false) {
  return reduced ? step.reducedMs : step.washMs;
}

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
