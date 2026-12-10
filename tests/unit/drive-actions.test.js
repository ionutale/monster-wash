import { describe, it, expect } from 'vitest';
import {
  ACTION_KINDS, validateAction, easeInOut, poseAt, isSpin
} from '../../src/lib/drive/actions.js';

const base = {
  id: 'forks',
  kind: 'raise',
  label: 'Raise the forks',
  part: '/art/drive/actions/lift-part.webp',
  socket: '/art/drive/actions/lift-socket.webp',
  icon: '/art/drive/actions/lift-icon.webp',
  pivot: { x: 0.5, y: 0.5 },
  rest: { dx: 0, dy: 0, angle: 0 },
  active: { dx: 0, dy: -0.2, angle: 0 },
  duration: 700,
  sound: 'actionLift',
  effect: null
};

describe('action model', () => {
  it('lists the ten primitives', () => {
    expect(ACTION_KINDS).toEqual([
      'raise', 'tip', 'spin', 'swing', 'open',
      'lights', 'spray', 'puff', 'bounce', 'tilt'
    ]);
  });

  it('accepts a valid rigged action', () => {
    expect(validateAction(base)).toEqual([]);
  });

  it('rejects a rig without a part, socket or icon', () => {
    expect(validateAction({ ...base, part: null })).toContain('part');
    expect(validateAction({ ...base, socket: null })).toContain('socket');
    expect(validateAction({ ...base, icon: null })).toContain('icon');
  });

  it('rejects a pivot outside 0..1 and a bad duration', () => {
    expect(validateAction({ ...base, pivot: { x: 1.2, y: 0.5 } })).toContain('pivot');
    expect(validateAction({ ...base, duration: 10 })).toContain('duration');
  });

  it('allows an effect-only action without a part or socket', () => {
    const lights = {
      ...base, kind: 'lights', part: null, socket: null,
      effect: { kind: 'lights', anchors: [{ x: 0.5, y: 0.4 }] }
    };
    expect(validateAction(lights)).toEqual([]);
  });

  it('eases from rest to active and back', () => {
    expect(poseAt(base, 0)).toEqual({ dx: 0, dy: 0, angle: 0 });
    expect(poseAt(base, 1)).toEqual({ dx: 0, dy: -0.2, angle: 0 });
    expect(poseAt(base, 0.5).dy).toBeCloseTo(-0.1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it('interpolates keyframed poses and clamps outside the keys', () => {
    const keyed = {
      ...base,
      keys: [
        { at: 0, dx: 0, dy: 0, angle: 0 },
        { at: 0.25, dx: 0, dy: 0.02, angle: -4 },
        { at: 0.6, dx: 0, dy: -0.04, angle: 0 },
        { at: 1, dx: 0, dy: -0.04, angle: -16 }
      ]
    };
    expect(validateAction(keyed)).toEqual([]);
    expect(poseAt(keyed, 0)).toEqual({ dx: 0, dy: 0, angle: 0 });
    expect(poseAt(keyed, 0.25)).toEqual({ dx: 0, dy: 0.02, angle: -4 });
    expect(poseAt(keyed, 0.6).dy).toBeCloseTo(-0.04);
    expect(poseAt(keyed, 0.6).angle).toBeCloseTo(0);
    expect(poseAt(keyed, 1)).toEqual({ dx: 0, dy: -0.04, angle: -16 });
    expect(poseAt(keyed, 0.425).dy).toBeCloseTo(-0.01);
    expect(poseAt(keyed, 2)).toEqual(poseAt(keyed, 1));
  });

  it('rejects malformed keyframes', () => {
    expect(validateAction({ ...base, keys: [] })).toContain('keys');
    expect(validateAction({ ...base, keys: [{ at: 0, dx: 0, dy: 0, angle: 0 }] })).toContain('keys');
    expect(validateAction({ ...base, keys: [
      { at: 0, dx: 0, dy: 0, angle: 0 },
      { at: 0.5, dx: Infinity, dy: 0, angle: 0 }
    ] })).toContain('keys');
    expect(validateAction({ ...base, keys: [
      { at: 0, dx: 0, dy: 0, angle: 0 },
      { at: 0.5, dx: 0, dy: 0, angle: 0 },
      { at: 0.4, dx: 0, dy: 0, angle: 0 }
    ] })).toContain('keys');
  });

  it('rejects an unknown effect kind and missing light anchors', () => {
    expect(validateAction({ ...base, effect: { kind: 'sparkles' } })).toContain('effect.kind');
    expect(validateAction({ ...base, kind: 'lights', part: null, socket: null, effect: { kind: 'lights' } })).toContain('effect.anchors');
  });

  it('knows a spin', () => {
    expect(isSpin({ ...base, kind: 'spin' })).toBe(true);
    expect(isSpin(base)).toBe(false);
  });
});
