import { describe, it, expect } from 'vitest';
import { MAIN_COURSE, TEST_COURSE } from '../../src/lib/drive/course.js';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';
import { heightAt } from '../../src/lib/drive/terrain.js';
import { driveProfile } from '../../src/lib/drive/stats.js';
import { createDriveSim } from '../../src/lib/drive/physics.js';

const DT = 1 / 60;

function simFor(id, course = MAIN_COURSE, startX = 0) {
  const vehicle = VEHICLES.find((entry) => entry.id === id);
  return createDriveSim(course, driveProfile(id), vehicle, startX);
}

function run(sim, input, seconds) {
  for (let t = 0; t < seconds; t += DT) sim.step(input, DT);
  return sim.state();
}

function driveToFinish(sim, input, seconds) {
  let t = 0;
  while (!sim.state().finished && t < seconds) {
    sim.step(input, DT);
    t += DT;
  }
  return { state: sim.state(), t };
}

describe('planck drive rig', () => {
  it('builds a chassis and one torque wheel per registry wheel', () => {
    for (const vehicle of VEHICLES) {
      const sim = simFor(vehicle.id);
      expect(sim.wheels.length, vehicle.id).toBe(vehicle.side.wheels.length);
      const state = sim.state();
      expect(Number.isFinite(state.x)).toBe(true);
      expect(Number.isFinite(state.y)).toBe(true);
      for (const wheel of sim.wheelPose()) {
        expect(Number.isFinite(wheel.dx)).toBe(true);
        expect(Number.isFinite(wheel.angle)).toBe(true);
      }
    }
  });

  it('sits still until GO is pressed', () => {
    const idle = run(simFor('patch'), {}, 4);
    expect(Math.abs(idle.x)).toBeLessThan(5);
    expect(Math.abs(idle.vx)).toBeLessThan(1);
  });

  it('coasts to a stop when GO is released', () => {
    const sim = simFor('patch', TEST_COURSE);
    const fast = run(sim, { go: true }, 2);
    expect(fast.vx).toBeGreaterThan(60);
    const stopped = run(sim, {}, 4);
    expect(Math.abs(stopped.vx)).toBeLessThan(2);
  });

  it('accelerates on GO and stops on BRAKE', () => {
    const sim = simFor('patch');
    const fast = run(sim, { go: true }, 3);
    expect(fast.vx).toBeGreaterThan(80);
    const stopped = run(sim, { brake: true }, 3);
    expect(Math.abs(stopped.vx)).toBeLessThan(3);
  });

  it('holds on a downhill while braking', () => {
    const sim = simFor('sarge', MAIN_COURSE, 980);
    const start = sim.state().x;
    run(sim, { brake: true }, 5);
    // A spawned body settles onto the slope first; after that the brake holds.
    expect(sim.state().x).toBeLessThan(start + 6);
  });

  it('gives less grip on ice than on asphalt', () => {
    const asphalt = simFor('siren');
    const ice = simFor('siren', MAIN_COURSE, 3000);
    run(asphalt, {}, 0.5);
    run(ice, {}, 0.5);
    const asphaltSpeed = run(asphalt, { go: true }, 1).vx;
    const iceSpeed = run(ice, { go: true }, 1).vx;
    expect(iceSpeed).toBeLessThan(asphaltSpeed - 15);
  });

  it('launches off the ramp and lands back on the course', () => {
    const sim = simFor('siren', MAIN_COURSE, 2650);
    let sawAir = false;
    for (let i = 0; i < 60 * 5; i += 1) {
      sim.step({ go: true }, DT);
      if (sim.state().airborne) sawAir = true;
      expect(Number.isFinite(sim.state().x)).toBe(true);
      expect(Number.isFinite(sim.state().y)).toBe(true);
    }
    expect(sawAir).toBe(true);
    const state = sim.state();
    expect(state.airborne).toBe(false);
    expect(state.y).toBeGreaterThan(heightAt(MAIN_COURSE, state.x));
  });

  it('is deterministic for the same inputs', () => {
    const runOnce = () => {
      const sim = simFor('patch');
      for (let i = 0; i < 600; i += 1) {
        sim.step({ go: i % 120 < 80 }, DT);
      }
      return sim.state();
    };
    const a = runOnce();
    const b = runOnce();
    expect(a.x).toBe(b.x);
    expect(a.y).toBe(b.y);
    expect(a.vx).toBe(b.vx);
    expect(a.pitch).toBe(b.pitch);
  });
});

describe('planck drive course', () => {
  it('finishes the test course on GO for every vehicle', () => {
    for (const vehicle of VEHICLES) {
      const { state, t } = driveToFinish(simFor(vehicle.id, TEST_COURSE), { go: true }, 20);
      expect(state.finished, `${vehicle.id} stuck after ${t.toFixed(0)}s`).toBe(true);
    }
  });

  it('finishes the main course on GO for the heaviest, lightest and lowest', { timeout: 60000 }, () => {
    for (const id of ['siren', 'rubble', 'rev']) {
      const { state, t } = driveToFinish(simFor(id), { go: true }, 150);
      expect(state.finished, `${id} stuck after ${t.toFixed(0)}s`).toBe(true);
      expect(t).toBeLessThan(150);
    }
  });

  it('stops at the flag and stays on the course', () => {
    const sim = simFor('patch', MAIN_COURSE, MAIN_COURSE.finishX - 100);
    const { state } = driveToFinish(sim, { go: true }, 10);
    expect(state.finished).toBe(true);
    expect(state.x).toBeGreaterThanOrEqual(MAIN_COURSE.finishX);
    expect(state.y).toBeGreaterThan(heightAt(MAIN_COURSE, state.x));
  });
});
