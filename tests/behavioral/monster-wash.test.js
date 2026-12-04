import { describe, it, expect } from 'vitest';
import { STEPS } from '../../src/lib/monster-wash/config.js';
import { createWash, toolState, tapTool, finishStep } from '../../src/lib/monster-wash/washMachine.js';

describe('Monster Wash — a full play-through', () => {
  it('washes Grumble from filthy to gleaming', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      expect(toolState(w, step.id)).toBe('active');
      w = tapTool(w, step.id);
      expect(w.phase).toBe(step.id === 'scrub' ? 'scrubbing' : 'washing');
      w = finishStep(w);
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
    w = finishStep(w);
    expect(w.index).toBe(1);
  });
});
