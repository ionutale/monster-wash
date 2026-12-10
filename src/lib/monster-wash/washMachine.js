// The pure wash state machine. The route owns wall-clock timers; this module
// owns what is allowed, so the hands-on loop can be tested without a browser.

import { STEPS } from './config.js';

const indexOf = (id) => STEPS.findIndex((step) => step.id === id);

export function createWash(seed = 1) {
  return {
    phase: 'idle',
    index: 0,
    work: 0,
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

  return { ...state, phase: 'working', work: 0 };
}

export function addWork(state, amount) {
  if (state.phase !== 'working') return state;
  if (!Number.isFinite(amount) || amount <= 0) return state;
  return { ...state, work: Math.min(1, (state.work ?? 0) + amount) };
}

export function finishStep(state) {
  if (state.phase !== 'working') return state;

  const step = STEPS[state.index];
  const finished = { ...state, dirt: step.dirt, foam: step.foam, work: 0 };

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
    work: 0,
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
  return STEPS[state.index]?.key ?? 'mwAllClean';
}

export function instructionKey(state) {
  return state.phase === 'working' ? 'mwRub' : null;
}

// Five segments for the dock strip. A finished stage is always full, the
// current stage carries the live rub, and later stages stay empty.
export function washProgress(state) {
  return STEPS.map((step, index) => {
    if (state.phase === 'victory' || index < state.index) {
      return { id: step.id, state: 'done', value: 1 };
    }
    if (index > state.index) {
      return { id: step.id, state: 'locked', value: 0 };
    }
    const raw = state.phase === 'working' ? state.work : 0;
    const value = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
    return { id: step.id, state: 'active', value };
  });
}
