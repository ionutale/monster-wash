import { describe, it, expect } from 'vitest';
import { ACTION_SOUNDS } from '../../src/lib/monster-wash/actionSounds.js';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';

describe('action sounds', () => {
  it('has a function for every configured action sound', () => {
    for (const vehicle of VEHICLES) {
      if (!vehicle.action) continue;
      expect(typeof ACTION_SOUNDS[vehicle.action.sound], vehicle.id).toBe('function');
    }
  });

  it('uses one unique sound key per vehicle', () => {
    const keys = VEHICLES.map((vehicle) => vehicle.action.sound);
    expect(keys).toHaveLength(21);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
