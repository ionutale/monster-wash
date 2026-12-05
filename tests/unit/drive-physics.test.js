import { describe, it, expect } from 'vitest';
import { MAIN_COURSE } from '../../src/lib/drive/course.js';
import { driveProfile } from '../../src/lib/drive/stats.js';
import { createDriveState, stepDrive } from '../../src/lib/drive/physics.js';

const step = (state, input, seconds, profile, course = MAIN_COURSE) => {
  let next = state;
  for (let t = 0; t < seconds; t += 1 / 60) {
    next = stepDrive(next, input, 1 / 60, course, profile);
  }
  return next;
};

describe('drive longitudinal physics', () => {
  it('auto-cruises with no input', () => {
    const profile = driveProfile('patch');
    const state = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: false }, 4, profile);
    expect(state.vx).toBeGreaterThan(45);
    expect(state.vx).toBeLessThan(60);
  });

  it('accelerates on GO and stops on BRAKE', () => {
    const profile = driveProfile('patch');
    const cruising = createDriveState(MAIN_COURSE, profile);
    const fast = step(cruising, { go: true, brake: false }, 3, profile);
    const stopped = step(fast, { go: false, brake: true }, 3, profile);
    expect(fast.vx).toBeGreaterThan(cruising.vx + 20);
    expect(stopped.vx).toBeLessThan(1);
  });

  it('returns to cruise when both pedals are released', () => {
    const profile = driveProfile('siren');
    const stopped = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: true }, 2, profile);
    const rolling = step(stopped, { go: false, brake: false }, 3, profile);
    expect(rolling.vx).toBeGreaterThan(40);
  });

  it('does not let the stall assist fight a held brake', () => {
    const profile = driveProfile('rubble');
    let state = createDriveState(MAIN_COURSE, profile);
    state = { ...state, x: 3400, vx: 0 };
    const braked = step(state, { go: false, brake: true }, 3, profile);
    expect(braked.assistMs).toBe(0);
    expect(braked.vx).toBeLessThan(1);
  });
});
