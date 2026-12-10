import { describe, it, expect } from 'vitest';
import {
  STEPS, HINT_MS, RUB_HINT_MS, RUB_HINT_REDUCED_MS,
  rubDistance, idleTimeout, particleBudget,
  VEHICLES, vehicleById
} from '../../src/lib/monster-wash/config.js';
import { validateAction } from '../../src/lib/drive/actions.js';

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

  it('registers every vehicle with its own art and mask', () => {
    expect(VEHICLES.map((v) => v.id)).toEqual([
      'grumble', 'spark', 'siren', 'bumble', 'scoop', 'patch', 'sarge', 'rubble', 'taxi', 'rumble', 'splash', 'munch', 'swirl', 'hook', 'clover', 'flurry', 'doze', 'roam', 'lift', 'gulp', 'rev'
    ]);
    expect(VEHICLES.map((v) => v.name)).toEqual([
      'Grumble', 'Spark', 'Siren', 'Bumble', 'Scoop', 'Patch', 'Sarge', 'Rubble', 'Cabby', 'Rumble', 'Splash', 'Munch', 'Swirl', 'Hook', 'Clover', 'Flurry', 'Doze', 'Roam', 'Lift', 'Gulp', 'Rev'
    ]);

    for (const vehicle of VEHICLES) {
      expect(vehicle.art).toMatch(/^\/art\/monster-wash\/.+\.webp$/);
      expect(vehicle.mask).toMatch(/^\/art\/monster-wash\/.+\.png$/);
      expect(vehicle.label).toContain(vehicle.name);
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
  it('gives every vehicle side art and spinning-wheel anchors', () => {
    const sideArts = new Set();
    for (const vehicle of VEHICLES) {
      expect(vehicle.side, vehicle.id).toBeTruthy();
      expect(vehicle.side.art, vehicle.id).toMatch(/^\/art\/drive\/.+-side\.webp$/);
      sideArts.add(vehicle.side.art);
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

describe('signature actions', () => {
  it('validates every configured signature action', () => {
    for (const vehicle of VEHICLES) {
      if (!vehicle.action) continue;
      expect(validateAction(vehicle.action), vehicle.id).toEqual([]);
    }
  });

  it('gives every vehicle exactly one action', () => {
    for (const vehicle of VEHICLES) {
      expect(vehicle.action, vehicle.id).toBeTruthy();
      expect(validateAction(vehicle.action), vehicle.id).toEqual([]);
    }
  });

  it('gives Lift a fork action', () => {
    const lift = vehicleById('lift');
    expect(lift.action.kind).toBe('raise');
    expect(lift.action.label).toBe('Raise the forks');
    expect(lift.action.sound).toBe('actionLift');
    expect(lift.action.part).toMatch(/lift-part\.webp$/);
    expect(lift.action.socket).toMatch(/lift-socket\.webp$/);
  });

  it('scoops and dumps Doze’s front blade behind its clamp', () => {
    const doze = vehicleById('doze');
    expect(doze.action.label).toBe('Scoop and dump');
    expect(doze.action.pivot).toEqual({ x: 0.8, y: 0.61 });
    expect(doze.action.clamp).toMatch(/doze-clamp\.webp$/);
    expect(doze.action.keys.length).toBeGreaterThan(3);
    expect(doze.action.keys[0].at).toBe(0);
    expect(doze.action.keys.at(-1).at).toBe(1);
    expect(doze.action.keys.some((key) => key.angle > 10)).toBe(true);
    expect(doze.action.active.angle).toBeGreaterThan(0);
  });

  it('rolls Swirl’s drum surface instead of spinning the part', () => {
    const swirl = vehicleById('swirl');
    expect(swirl.action.kind).toBe('spin');
    expect(swirl.action.roll).toBe(true);
    expect(swirl.action.active.angle).toBe(0);
    expect(swirl.action.part).toMatch(/swirl-part\.webp$/);
  });
});
