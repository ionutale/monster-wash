import { describe, it, expect } from 'vitest';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';
import { DRIVE_STATS, driveProfile } from '../../src/lib/drive/stats.js';

describe('drive stats', () => {
  it('gives every registry vehicle a 1-5 profile', () => {
    for (const vehicle of VEHICLES) {
      const stats = DRIVE_STATS[vehicle.id];
      expect(stats, vehicle.id).toBeTruthy();
      for (const key of ['topSpeed', 'acceleration', 'brake', 'weight']) {
        expect(stats[key], `${vehicle.id}.${key}`).toBeGreaterThanOrEqual(1);
        expect(stats[key], `${vehicle.id}.${key}`).toBeLessThanOrEqual(5);
      }
    }
  });

  it('scales every top speed by 2.5', () => {
    const siren = driveProfile('siren');
    expect(siren.maxSpeed).toBeCloseTo((60 + 5 * 20) * 2.5);
    expect(driveProfile('bumble').maxSpeed).toBeCloseTo((60 + 2 * 20) * 2.5);
  });

  it('derives finite, ordered handling values', () => {
    const siren = driveProfile('siren');
    const bumble = driveProfile('bumble');
    expect(siren.maxSpeed).toBeGreaterThan(bumble.maxSpeed);
    expect(siren.weightFactor).toBeLessThan(bumble.weightFactor);
    for (const value of Object.values(siren).filter((v) => typeof v === 'number')) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(driveProfile('nope')).toBeNull();
  });
});
