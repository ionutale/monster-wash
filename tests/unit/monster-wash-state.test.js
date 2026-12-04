import { describe, it, expect } from 'vitest';
import { STEPS } from '../../src/lib/monster-wash/config.js';
import {
  createWash, activeStep, toolState, tapTool, finishStep, resetWash, statusKey
} from '../../src/lib/monster-wash/washMachine.js';

describe('monster wash machine', () => {
  it('starts dirty on Suds with only the first tool active', () => {
    const w = createWash(7);
    expect(w).toMatchObject({
      phase: 'idle', index: 0, dirt: 1, foam: 0, shine: false, seed: 7, washes: 0, nudge: 0
    });
    expect(activeStep(w).id).toBe('suds');
    expect(toolState(w, 'suds')).toBe('active');
    expect(toolState(w, 'scrub')).toBe('locked');
    expect(statusKey(w)).toBe('mwSuds');
  });

  it('nudges without advancing when a future tool is tapped', () => {
    const w = createWash(7);
    const nudged = tapTool(w, 'rinse');
    expect(nudged.phase).toBe('idle');
    expect(nudged.index).toBe(0);
    expect(nudged.nudge).toBe(1);
    expect(tapTool(nudged, 'suds').phase).toBe('washing');
  });

  it('ignores every tool tap while an effect runs', () => {
    const washing = tapTool(createWash(7), 'suds');
    expect(tapTool(washing, 'suds')).toBe(washing);
    expect(tapTool(washing, 'rinse')).toBe(washing);
  });

  it('arms Scrub as a hands-on phase, not an auto-effect', () => {
    let w = finishStep(tapTool(createWash(7), 'suds'));
    expect(w.index).toBe(1);
    w = tapTool(w, 'scrub');
    expect(w.phase).toBe('scrubbing');
    w = finishStep(w);
    expect(w.index).toBe(2);
    expect(w.dirt).toBe(0.55);
  });

  it('reaches victory after Shine with zero dirt and a wash counted', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      w = tapTool(w, step.id);
      w = finishStep(w);
    }
    expect(w.phase).toBe('victory');
    expect(w.dirt).toBe(0);
    expect(w.shine).toBe(true);
    expect(w.washes).toBe(1);
    expect(statusKey(w)).toBe('mwAllClean');
    for (const step of STEPS) expect(toolState(w, step.id)).toBe('done');
  });

  it('resets to a dirty Suds round and keeps the wash count', () => {
    let w = { ...createWash(7), phase: 'victory', shine: true, washes: 2, dirt: 0 };
    w = resetWash(w, 9);
    expect(w).toMatchObject({
      phase: 'idle', index: 0, dirt: 1, foam: 0, shine: false, seed: 9, washes: 2, nudge: 0
    });
  });
});
