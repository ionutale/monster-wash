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

  it('uses unique recipe keys', () => {
    const keys = Object.keys(ACTION_SOUNDS);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
