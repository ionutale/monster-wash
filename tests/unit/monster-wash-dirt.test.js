import { describe, it, expect } from 'vitest';
import { makeSplats, brushRadius, brushPath } from '../../src/lib/monster-wash/dirt.js';

describe('mud geometry', () => {
  it('is deterministic for a seed and different across seeds', () => {
    const a = makeSplats(7);
    expect(a).toEqual(makeSplats(7));
    expect(a).not.toEqual(makeSplats(8));
    expect(a).toHaveLength(14);
  });

  it('keeps splats inside the truck face with usable sizes', () => {
    for (const s of makeSplats(7)) {
      expect(s.x).toBeGreaterThanOrEqual(0.05);
      expect(s.x).toBeLessThanOrEqual(0.95);
      expect(s.y).toBeGreaterThanOrEqual(0.05);
      expect(s.y).toBeLessThanOrEqual(0.95);
      expect(s.rx).toBeGreaterThanOrEqual(0.06);
      expect(s.rx).toBeLessThanOrEqual(0.2);
      expect(s.alpha).toBeGreaterThanOrEqual(0.55);
      expect(s.alpha).toBeLessThanOrEqual(0.95);
    }
  });

  it('scales the brush to the truck but keeps it usable', () => {
    expect(brushRadius(800)).toBe(44);
    expect(brushRadius(320)).toBe(28);
    expect(brushRadius(2000)).toBe(56);
  });

  it('walks a brush line including both ends', () => {
    expect(brushPath(0, 0, 40, 0, 8)).toEqual([
      { x: 0, y: 0 }, { x: 8, y: 0 }, { x: 16, y: 0 },
      { x: 24, y: 0 }, { x: 32, y: 0 }, { x: 40, y: 0 }
    ]);
    expect(brushPath(10, 10, 10, 10)).toEqual([{ x: 10, y: 10 }]);
  });
});
