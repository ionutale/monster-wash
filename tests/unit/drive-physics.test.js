import { describe, it, expect } from 'vitest';
import { MAIN_COURSE } from '../../src/lib/drive/course.js';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';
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
  it('auto-cruises when the idle auto-start is on', () => {
    const profile = driveProfile('patch');
    const state = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: false, auto: true }, 4, profile);
    expect(state.vx).toBeGreaterThan(45);
    expect(state.vx).toBeLessThan(60);
  });

  it('waits for GO when the idle auto-start is off', () => {
    const profile = driveProfile('patch');
    const state = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: false }, 4, profile);
    expect(state.vx).toBe(0);
    expect(state.x).toBe(0);
  });

  it('accelerates on GO and stops on BRAKE', () => {
    const profile = driveProfile('patch');
    const cruising = createDriveState(MAIN_COURSE, profile);
    const fast = step(cruising, { go: true, brake: false }, 3, profile);
    const stopped = step(fast, { go: false, brake: true }, 3, profile);
    expect(fast.vx).toBeGreaterThan(cruising.vx + 20);
    expect(stopped.vx).toBeLessThan(1);
  });

  it('auto-start returns to cruise after the pedals are released', () => {
    const profile = driveProfile('siren');
    const stopped = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: true }, 2, profile);
    const rolling = step(stopped, { go: false, brake: false, auto: true }, 3, profile);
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

describe('drive no-fail on the real course', () => {
  it('finishes the main course with no input for every vehicle', { timeout: 30000 }, () => {
    for (const vehicle of VEHICLES) {
      const profile = driveProfile(vehicle.id);
      let state = createDriveState(MAIN_COURSE, profile);
      let t = 0;
      while (!state.finished && t < 240) {
        state = stepDrive(state, { go: false, brake: false, auto: true }, 1 / 60, MAIN_COURSE, profile);
        t += 1 / 60;
      }
      expect(state.finished, `${vehicle.id} stuck at ${state.x.toFixed(0)} after ${t.toFixed(0)}s`).toBe(true);
    }
  });

  it('holds still on a downhill while braking', () => {
    const profile = driveProfile('sarge');
    let state = { ...createDriveState(MAIN_COURSE, profile), x: 980, vx: 20 };
    const start = state.x;
    for (let i = 0; i < 60 * 20; i += 1) {
      state = stepDrive(state, { go: false, brake: true }, 1 / 60, MAIN_COURSE, profile);
    }
    expect(state.x).toBeLessThan(start + 2);
  });

  it('recovers after stopping in the mud', () => {
    const profile = driveProfile('sarge');
    let state = { ...createDriveState(MAIN_COURSE, profile), x: 1700, vx: 0 };
    for (let i = 0; i < 60 * 20; i += 1) {
      state = stepDrive(state, { go: false, brake: false, auto: true }, 1 / 60, MAIN_COURSE, profile);
    }
    expect(state.x).toBeGreaterThan(1720);
  });

  it('caps speed in mud', () => {
    const profile = driveProfile('siren');
    let state = { ...createDriveState(MAIN_COURSE, profile), x: 1400, vx: 160 };
    for (let i = 0; i < 60 * 5; i += 1) {
      state = stepDrive(state, { go: true, brake: false }, 1 / 60, MAIN_COURSE, profile);
    }
    expect(state.vx).toBeLessThanOrEqual(profile.maxSpeed * 0.44 + 1);
  });
});

describe('drive surface and determinism checks', () => {
  it('is deterministic for the same inputs', () => {
    const profile = driveProfile('patch');
    const run = () => {
      let state = createDriveState(MAIN_COURSE, profile);
      for (let i = 0; i < 600; i += 1) {
        state = stepDrive(state, { go: i % 120 < 80, brake: false }, 1 / 60, MAIN_COURSE, profile);
      }
      return state;
    };
    const a = run();
    const b = run();
    expect(a.x).toBe(b.x);
    expect(a.vx).toBe(b.vx);
    expect(a.y).toBe(b.y);
  });

  it('brakes less on ice than on asphalt', () => {
    const profile = driveProfile('siren');
    let asphalt = { ...createDriveState(MAIN_COURSE, profile), x: 0, vx: 100 };
    let ice = { ...createDriveState(MAIN_COURSE, profile), x: 2500, vx: 100 };
    for (let i = 0; i < 60; i += 1) {
      asphalt = stepDrive(asphalt, { go: false, brake: true }, 1 / 60, MAIN_COURSE, profile);
      ice = stepDrive(ice, { go: false, brake: true }, 1 / 60, MAIN_COURSE, profile);
    }
    expect(ice.vx).toBeGreaterThan(asphalt.vx);
  });
});
