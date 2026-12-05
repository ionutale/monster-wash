import { describe, it, expect } from 'vitest';
import { MAIN_COURSE } from '../../src/lib/drive/course.js';
import { heightAt } from '../../src/lib/drive/terrain.js';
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

describe('drive jumps and finish', () => {
  it('launches off the ramp and lands back on terrain', () => {
    const profile = driveProfile('siren');
    let state = createDriveState(MAIN_COURSE, profile);
    state = { ...state, x: 1955, vx: profile.maxSpeed };
    let sawAir = false;
    for (let i = 0; i < 60 * 8; i += 1) {
      state = stepDrive(state, { go: true, brake: false }, 1 / 60, MAIN_COURSE, profile);
      if (state.airborne) sawAir = true;
    }
    expect(sawAir).toBe(true);
    expect(state.airborne).toBe(false);
    expect(Number.isFinite(state.y)).toBe(true);
    expect(state.y).toBeCloseTo(heightAt(MAIN_COURSE, state.x), 0);
  });

  it('never leaves the world on a slow jump or a full-speed jump', () => {
    for (const speed of [30, 160]) {
      const profile = driveProfile('siren');
      let state = { ...createDriveState(MAIN_COURSE, profile), x: 1955, vx: speed };
      for (let i = 0; i < 60 * 10; i += 1) {
        state = stepDrive(state, { go: true, brake: false }, 1 / 60, MAIN_COURSE, profile);
        expect(Number.isFinite(state.x)).toBe(true);
        expect(Number.isFinite(state.y)).toBe(true);
      }
      expect(state.y).toBeCloseTo(heightAt(MAIN_COURSE, state.x), 0);
    }
  });

  it('finishes and stops at the flag', () => {
    const profile = driveProfile('patch');
    let state = { ...createDriveState(MAIN_COURSE, profile), x: MAIN_COURSE.finishX - 20, vx: 80 };
    state = step(state, { go: true, brake: false }, 3, profile);
    expect(state.finished).toBe(true);
    expect(state.x).toBeLessThanOrEqual(MAIN_COURSE.length);
    expect(state.vx).toBeLessThan(80);
  });
});
