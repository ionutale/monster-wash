import { describe, it, expect } from 'vitest';
import { makeLoopableNoise } from '../../src/lib/drive/engineNoise.js';

describe('engine noise', () => {
  it('crossfades the loop boundary so the seam is continuous', () => {
    const length = 1000;
    const fade = 50;
    const total = length + fade;
    let n = 0;
    const ramp = () => n++ / total;

    const data = makeLoopableNoise(length, fade, ramp);
    expect(data).toHaveLength(length);

    const step = 2 / total;
    expect(Math.abs(data[0] - data[length - 1])).toBeLessThan(step * 1.5);
  });
});
