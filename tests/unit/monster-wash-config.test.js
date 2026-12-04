import { describe, it, expect } from 'vitest';
import {
  STEPS, SCRUB, HINT_MS, SCRUB_HINT_MS, stepDuration, particleBudget
} from '../../src/lib/monster-wash/config.js';

describe('monster wash config', () => {
  it('runs the five wash steps in order', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    for (const step of STEPS) {
      expect(step.key).toBeTruthy();
      expect(step.icon).toBeTruthy();
    }
    // Scrub is hands-on (SCRUB windows), not an auto-play effect.
    for (const step of STEPS.filter((s) => s.id !== 'scrub')) {
      expect(step.washMs).toBeGreaterThan(0);
      expect(step.reducedMs).toBeGreaterThan(0);
    }
    expect(stepDuration(STEPS.find((s) => s.id === 'scrub'), false)).toBe(0);
  });

  it('only ever reduces dirt', () => {
    expect(STEPS.map((s) => s.dirt)).toEqual([1, 0.55, 0, 0, 0]);
  });

  it('uses the agreed timings', () => {
    expect(stepDuration(STEPS[0], false)).toBe(2200);
    expect(stepDuration(STEPS[0], true)).toBe(350);
    expect(SCRUB).toMatchObject({
      contactMs: 4000, capMs: 8000, reducedContactMs: 600, reducedCapMs: 1200
    });
    expect(HINT_MS).toBe(6000);
    expect(SCRUB_HINT_MS).toBe(2000);
  });

  it('scales the particle budget for age 2', () => {
    expect(particleBudget(2)).toEqual({ foam: 36, water: 48, sparkle: 30, mud: 14 });
    expect(particleBudget(4)).toEqual({ foam: 60, water: 80, sparkle: 50, mud: 24 });
  });
});
