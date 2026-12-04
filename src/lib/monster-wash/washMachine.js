// The pure wash state machine. The route owns wall-clock timers; this module
// owns what is allowed, so the five-step loop can be tested without a browser.

import { STEPS } from './config.js';

const indexOf = (id) => STEPS.findIndex((step) => step.id === id);

export function createWash(seed = 1) {
  return {
    phase: 'idle',
    index: 0,
    dirt: 1,
    foam: 0,
    shine: false,
    seed: Number.isFinite(seed) ? seed : 1,
    washes: 0,
    nudge: 0
  };
}

export function activeStep(state) {
  if (state.phase === 'victory') return null;
  return STEPS[state.index] ?? null;
}

export function toolState(state, id) {
  const stepIndex = indexOf(id);
  if (stepIndex === -1) return 'locked';
  if (state.phase === 'victory' || stepIndex < state.index) return 'done';
  if (stepIndex === state.index) return 'active';
  return 'locked';
}

export function tapTool(state, id) {
  if (state.phase !== 'idle') return state;
  const stepIndex = indexOf(id);
  if (stepIndex === -1 || stepIndex < state.index) return state;
  if (stepIndex > state.index) return { ...state, nudge: state.nudge + 1 };

  const step = STEPS[state.index];
  return { ...state, phase: step.id === 'scrub' ? 'scrubbing' : 'washing' };
}

export function finishStep(state) {
  if (state.phase !== 'washing' && state.phase !== 'scrubbing') return state;

  const step = STEPS[state.index];
  const finished = { ...state, dirt: step.dirt, foam: step.foam };

  if (state.index >= STEPS.length - 1) {
    return {
      ...finished,
      phase: 'victory',
      dirt: 0,
      foam: 0,
      shine: true,
      washes: state.washes + 1
    };
  }

  return { ...finished, index: state.index + 1, phase: 'idle' };
}

export function resetWash(state, seed = 1) {
  return {
    phase: 'idle',
    index: 0,
    dirt: 1,
    foam: 0,
    shine: false,
    seed: Number.isFinite(seed) ? seed : 1,
    washes: state.washes ?? 0,
    nudge: 0
  };
}

export function statusKey(state) {
  if (state.phase === 'victory') return 'mwAllClean';
  if (state.phase === 'scrubbing') return 'mwScrub';
  return STEPS[state.index]?.key ?? 'mwAllClean';
}
