import { describe, it, expect } from 'vitest';
import { STEPS } from '../../src/lib/monster-wash/config.js';
import {
  createWash, activeStep, toolState, tapTool, addWork, finishStep, resetWash,
  statusKey, instructionKey, washProgress
} from '../../src/lib/monster-wash/washMachine.js';

describe('monster wash machine', () => {
  it('starts dirty on Suds with only the first tool active', () => {
    const w = createWash(7);
    expect(w).toMatchObject({
      phase: 'idle', work: 0, index: 0, dirt: 1, foam: 0, shine: false,
      seed: 7, washes: 0, nudge: 0
    });
    expect(activeStep(w).id).toBe('suds');
    expect(toolState(w, 'suds')).toBe('active');
    expect(toolState(w, 'scrub')).toBe('locked');
    expect(statusKey(w)).toBe('mwSuds');
    expect(instructionKey(w)).toBeNull();
  });

  it('nudges without advancing when a future tool is tapped', () => {
    const w = createWash(7);
    const nudged = tapTool(w, 'rinse');
    expect(nudged.phase).toBe('idle');
    expect(nudged.index).toBe(0);
    expect(nudged.nudge).toBe(1);
    expect(tapTool(nudged, 'suds').phase).toBe('working');
  });

  it('ignores every tool tap while a step is active', () => {
    const working = tapTool(createWash(7), 'suds');
    expect(tapTool(working, 'suds')).toBe(working);
    expect(tapTool(working, 'rinse')).toBe(working);
  });

  it('arms every step as work, including Scrub', () => {
    let w = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    expect(w.index).toBe(1);
    w = tapTool(w, 'scrub');
    expect(w.phase).toBe('working');
    w = finishStep(addWork(w, 1));
    expect(w.index).toBe(2);
    expect(w.dirt).toBe(0.55);
  });

  it('adds work only while working, ignores junk and clamps at one', () => {
    expect(addWork(createWash(7), 0.5)).toEqual(createWash(7));
    const w = tapTool(createWash(7), 'suds');
    expect(addWork(w, 0.4).work).toBe(0.4);
    expect(addWork(addWork(w, 0.8), 0.8).work).toBe(1);
    expect(addWork(w, -0.2)).toBe(w);
    expect(addWork(w, Number.NaN)).toBe(w);
    expect(addWork(w, 0)).toBe(w);
    expect(instructionKey(w)).toBe('mwRub');
    expect(statusKey(w)).toBe('mwSuds');
  });

  it('resets work when a step finishes', () => {
    const done = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    expect(done).toMatchObject({ index: 1, work: 0 });
  });

  it('reaches victory after Shine with zero dirt and a wash counted', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      w = tapTool(w, step.id);
      w = finishStep(addWork(w, 1));
    }
    expect(w.phase).toBe('victory');
    expect(w.work).toBe(0);
    expect(w.dirt).toBe(0);
    expect(w.shine).toBe(true);
    expect(w.washes).toBe(1);
    expect(statusKey(w)).toBe('mwAllClean');
    expect(instructionKey(w)).toBeNull();
    for (const step of STEPS) expect(toolState(w, step.id)).toBe('done');
  });

  it('resets to a dirty Suds round and keeps the wash count', () => {
    let w = { ...createWash(7), phase: 'victory', shine: true, washes: 2, dirt: 0, work: 1 };
    w = resetWash(w, 9);
    expect(w).toMatchObject({
      phase: 'idle', work: 0, index: 0, dirt: 1, foam: 0, shine: false,
      seed: 9, washes: 2, nudge: 0
    });
  });
});

describe('wash progress', () => {
  it('starts with only Suds active at zero', () => {
    const progress = washProgress(createWash(7));
    expect(progress.map((s) => s.id)).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    expect(progress[0]).toEqual({ id: 'suds', state: 'active', value: 0 });
    for (const segment of progress.slice(1)) {
      expect(segment.state).toBe('locked');
      expect(segment.value).toBe(0);
    }
  });

  it('maps current work onto the active segment', () => {
    const working = addWork(tapTool(createWash(7), 'suds'), 0.4);
    const progress = washProgress(working);
    expect(progress[0]).toEqual({ id: 'suds', state: 'active', value: 0.4 });
    expect(progress[1].state).toBe('locked');
  });

  it('marks a finished stage done and activates the next at zero', () => {
    const finished = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    const progress = washProgress(finished);
    expect(progress[0]).toEqual({ id: 'suds', state: 'done', value: 1 });
    expect(progress[1]).toEqual({ id: 'scrub', state: 'active', value: 0 });
    expect(progress[2].state).toBe('locked');
  });

  it('clamps junk and overflow work to 0..1', () => {
    const working = tapTool(createWash(7), 'suds');
    expect(washProgress({ ...working, work: 1.4 })[0].value).toBe(1);
    expect(washProgress({ ...working, work: -0.3 })[0].value).toBe(0);
    expect(washProgress({ ...working, work: Number.NaN })[0].value).toBe(0);
  });

  it('reports every segment done at victory', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      w = finishStep(addWork(tapTool(w, step.id), 1));
    }
    expect(w.phase).toBe('victory');
    for (const segment of washProgress(w)) {
      expect(segment.state).toBe('done');
      expect(segment.value).toBe(1);
    }
  });
});
