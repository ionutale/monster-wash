import { describe, it, expect } from 'vitest';
import {
  STEPS, HINT_MS, RUB_HINT_MS, RUB_HINT_REDUCED_MS,
  rubDistance, idleTimeout, particleBudget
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
});
