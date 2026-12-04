import { describe, it, expect } from 'vitest';
import { maskGridFromAlpha, isOnMask } from '../../src/lib/monster-wash/mask.js';

function grid2x2() {
  const rgba = new Uint8ClampedArray(2 * 2 * 4);
  rgba[3] = 255;   // (0,0) opaque
  rgba[15] = 255;  // (1,1) opaque
  return maskGridFromAlpha(rgba, 2, 2);
}

describe('mask sampling', () => {
  it('builds a grid from alpha and counts opaque cells', () => {
    const grid = grid2x2();
    expect(grid).toMatchObject({ cols: 2, rows: 2, count: 2 });
    expect(Array.from(grid.cells)).toEqual([1, 0, 0, 1]);
  });

  it('answers inside, outside and edge points', () => {
    const grid = grid2x2();
    expect(isOnMask(grid, 0.25, 0.25)).toBe(true);
    expect(isOnMask(grid, 0.75, 0.25)).toBe(false);
    expect(isOnMask(grid, 0.75, 0.75)).toBe(true);
    expect(isOnMask(grid, -0.01, 0.5)).toBe(false);
    expect(isOnMask(grid, 1, 0.5)).toBe(false);
  });

  it('falls back to the rectangle when there is no usable mask', () => {
    expect(isOnMask(null, 0.5, 0.5)).toBe(true);
    const empty = maskGridFromAlpha(new Uint8ClampedArray(16), 2, 2);
    expect(empty.count).toBe(0);
    expect(isOnMask(empty, 0.5, 0.5)).toBe(true);
  });
});
