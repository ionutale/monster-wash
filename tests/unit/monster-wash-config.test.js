import { describe, it, expect } from 'vitest';
import {
  STEPS, HINT_MS, RUB_HINT_MS, RUB_HINT_REDUCED_MS,
  rubDistance, idleTimeout, particleBudget,
  VEHICLES, vehicleById
} from '../../src/lib/monster-wash/config.js';

describe('monster wash config', () => {
  it('runs the five wash steps in order, each hands-on', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    expect(STEPS.map((s) => s.mode)).toEqual(['soap', 'scrub', 'rinse', 'dry', 'polish']);
    expect(STEPS.map((s) => s.rub)).toEqual([5, 6, 5, 5, 5]);
    expect(STEPS.map((s) => s.reducedRub)).toEqual([2.5, 3, 2.5, 2.5, 2.5]);
    expect(STEPS.map((s) => s.idleMs)).toEqual([8000, 8000, 8000, 8000, 8000]);
    expect(STEPS.map((s) => s.reducedIdleMs)).toEqual([4000, 4000, 4000, 4000, 4000]);
    for (const step of STEPS) {
      expect(step.key).toBeTruthy();
      expect(step.icon).toBeTruthy();
      expect(step.rub).toBeGreaterThan(0);
      expect(step.reducedRub).toBeLessThan(step.rub);
      expect(step.idleMs).toBeGreaterThan(0);
      expect(step.reducedIdleMs).toBeLessThan(step.idleMs);
    }
  });

  it('only ever reduces dirt', () => {
    expect(STEPS.map((s) => s.dirt)).toEqual([1, 0.55, 0, 0, 0]);
  });

  it('uses the agreed rub and idle values', () => {
    expect(rubDistance(STEPS[1], false)).toBe(6);
    expect(rubDistance(STEPS[1], true)).toBe(3);
    expect(idleTimeout(STEPS[0], false)).toBe(8000);
    expect(idleTimeout(STEPS[0], true)).toBe(4000);
    expect(HINT_MS).toBe(6000);
    expect(RUB_HINT_MS).toBe(2000);
    expect(RUB_HINT_REDUCED_MS).toBe(600);
  });

  it('scales the particle budget for age 2', () => {
    expect(particleBudget(2)).toEqual({ foam: 36, water: 48, sparkle: 30, mud: 14 });
    expect(particleBudget(4)).toEqual({ foam: 60, water: 80, sparkle: 50, mud: 24 });
  });

  it('registers both vehicles with their own art, mask and eye anchor', () => {
    expect(VEHICLES.map((v) => v.id)).toEqual([
      'grumble', 'spark', 'siren', 'bumble', 'scoop', 'patch', 'sarge', 'rubble', 'taxi', 'rumble'
    ]);
    expect(VEHICLES.map((v) => v.name)).toEqual([
      'Grumble', 'Spark', 'Siren', 'Bumble', 'Scoop', 'Patch', 'Sarge', 'Rubble', 'Cabby', 'Rumble'
    ]);

    for (const vehicle of VEHICLES) {
      expect(vehicle.art).toMatch(/^\/art\/monster-wash\/.+\.webp$/);
      expect(vehicle.mask).toMatch(/^\/art\/monster-wash\/.+\.png$/);
      expect(vehicle.label).toContain(vehicle.name);
      expect(vehicle.eye.left).toBeGreaterThan(0);
      expect(vehicle.eye.top).toBeGreaterThan(0);
      expect(vehicle.eye.width).toBeGreaterThan(0);
      expect(vehicle.eye.left + vehicle.eye.width).toBeLessThan(1);
    }

    const arts = new Set(VEHICLES.map((v) => v.art));
    const masks = new Set(VEHICLES.map((v) => v.mask));
    expect(arts.size).toBe(VEHICLES.length);
    expect(masks.size).toBe(VEHICLES.length);
  });

  it('looks a vehicle up by id and ignores unknown ids', () => {
    expect(vehicleById('spark')?.name).toBe('Spark');
    expect(vehicleById('nope')).toBeNull();
  });
});

describe('drive side-view art', () => {
  it('gives every vehicle side art, an eye and spinning-wheel anchors', () => {
    const sideArts = new Set();
    for (const vehicle of VEHICLES) {
      expect(vehicle.side, vehicle.id).toBeTruthy();
      expect(vehicle.side.art, vehicle.id).toMatch(/^\/art\/drive\/.+-side\.webp$/);
      sideArts.add(vehicle.side.art);

      for (const value of Object.values(vehicle.side.eye)) {
        expect(value).toBeGreaterThan(0);
        expect(value).toBeLessThan(1);
      }
      expect(vehicle.side.wheels.length).toBeGreaterThanOrEqual(2);
      for (const wheel of vehicle.side.wheels) {
        expect(wheel.x).toBeGreaterThan(0);
        expect(wheel.x).toBeLessThan(1);
        expect(wheel.y).toBeGreaterThan(0);
        expect(wheel.y).toBeLessThan(1);
        expect(wheel.size).toBeGreaterThan(0.1);
        expect(wheel.size).toBeLessThan(0.4);
      }
      expect(vehicle.side.groundOffset).toBeGreaterThan(0.8);
      expect(vehicle.side.groundOffset).toBeLessThan(1);
    }
    expect(sideArts.size).toBe(VEHICLES.length);
  });
});
