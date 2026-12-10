import { describe, it, expect } from 'vitest';
import { STEPS } from '../../src/lib/monster-wash/config.js';
import {
  createWash, toolState, tapTool, addWork, finishStep, washProgress
} from '../../src/lib/monster-wash/washMachine.js';

describe('Monster Wash — a full play-through', () => {
  it('washes Grumble from filthy to gleaming', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      expect(toolState(w, step.id)).toBe('active');
      w = tapTool(w, step.id);
      expect(w.phase).toBe('working');
      w = finishStep(addWork(w, 1));
      expect(toolState(w, step.id)).toBe('done');
    }
    expect(w.phase).toBe('victory');
    expect(w.shine).toBe(true);
    expect(w.dirt).toBe(0);
    expect(w.washes).toBe(1);
  });

  it('lets a child touch the wrong tool and carry on', () => {
    let w = createWash(3);
    w = tapTool(w, 'shine');
    expect(w.phase).toBe('idle');
    w = tapTool(w, 'suds');
    w = finishStep(addWork(w, 1));
    expect(w.index).toBe(1);
  });

  it('fills each progress stage in order and finishes all green', () => {
    let w = createWash(7);
    expect(washProgress(w).map((s) => s.state)).toEqual([
      'active', 'locked', 'locked', 'locked', 'locked'
    ]);

    for (const step of STEPS) {
      w = addWork(tapTool(w, step.id), 0.5);
      expect(washProgress(w).find((s) => s.id === step.id)).toEqual({
        id: step.id, state: 'active', value: 0.5
      });
      w = finishStep(addWork(w, 1));
      expect(washProgress(w).find((s) => s.id === step.id)).toEqual({
        id: step.id, state: 'done', value: 1
      });
    }

    expect(washProgress(w).every((s) => s.state === 'done' && s.value === 1)).toBe(true);
  });
});
