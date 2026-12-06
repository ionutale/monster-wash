import { describe, it, expect } from 'vitest';
import { MAIN_COURSE, TEST_COURSE } from '../../src/lib/drive/course.js';
import { heightAt, slopeAt, surfaceAt, progressAt } from '../../src/lib/drive/terrain.js';

describe('drive terrain', () => {
  it('defines the big course and a compact test course', () => {
    expect(MAIN_COURSE.length).toBe(20000);
    expect(MAIN_COURSE.finishX).toBe(19960);
    expect(TEST_COURSE.length).toBeLessThan(MAIN_COURSE.length / 4);
  });

  it('samples every surface across the course', () => {
    expect(surfaceAt(MAIN_COURSE, 300)).toBe('asphalt');
    expect(surfaceAt(MAIN_COURSE, 900)).toBe('grass');
    expect(surfaceAt(MAIN_COURSE, 1350)).toBe('mud');
    expect(surfaceAt(MAIN_COURSE, 1500)).toBe('wood');
    expect(surfaceAt(MAIN_COURSE, 2100)).toBe('wood');
    expect(surfaceAt(MAIN_COURSE, 2500)).toBe('mud');
    expect(surfaceAt(MAIN_COURSE, 3000)).toBe('ice');
    expect(surfaceAt(MAIN_COURSE, 3800)).toBe('grass');
    expect(surfaceAt(MAIN_COURSE, 4400)).toBe('asphalt');
    expect(surfaceAt(MAIN_COURSE, 19800)).toBe('asphalt');
    expect(MAIN_COURSE.bridges).toHaveLength(5);
    expect(MAIN_COURSE.bridges[0].width).toBe(1000);
  });

  it('keeps the heightfield continuous and finite', () => {
    let previous = heightAt(MAIN_COURSE, 0);
    for (let x = 0; x <= MAIN_COURSE.length; x += 10) {
      const y = heightAt(MAIN_COURSE, x);
      expect(Number.isFinite(y)).toBe(true);
      expect(Math.abs(y - previous)).toBeLessThan(7);
      previous = y;
    }
    expect(progressAt(MAIN_COURSE, 0)).toBe(0);
    expect(progressAt(MAIN_COURSE, 99999)).toBe(1);
    expect(slopeAt(MAIN_COURSE, 3400)).toBeGreaterThan(0);
  });
});
