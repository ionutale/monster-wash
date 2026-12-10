import { describe, it, expect } from 'vitest';
import { ENGINE_PRESETS, enginePose, shouldBlip } from '../../src/lib/drive/enginePose.js';

describe('engine pose', () => {
  it('idles quietly at rest', () => {
    const pose = enginePose({ speed: 0 });
    expect(pose.norm).toBe(0);
    expect(pose.freq).toBe(55);
    expect(pose.bodyFreq).toBe(110);
    expect(pose.cutoff).toBe(320);
    expect(pose.gain).toBeCloseTo(0.03);
    expect(pose.chugRate).toBe(8);
  });

  it('revs and brightens with speed', () => {
    const pose = enginePose({ speed: 420, maxSpeed: 420 });
    expect(pose.norm).toBe(1);
    expect(pose.freq).toBe(115);
    expect(pose.bodyFreq).toBe(230);
    expect(pose.cutoff).toBe(1500);
    expect(pose.gain).toBeCloseTo(0.16);
  });

  it('adds pitch and gain on throttle', () => {
    const pose = enginePose({ speed: 420, maxSpeed: 420, throttle: true });
    expect(pose.freq).toBe(121);
    expect(pose.gain).toBeCloseTo(0.18);
  });

  it('clamps over-speed and darkens in mud', () => {
    expect(enginePose({ speed: 900, maxSpeed: 420 }).norm).toBe(1);
    expect(enginePose({ speed: 420, maxSpeed: 420, surface: 'mud' }).cutoff).toBe(1410);
  });

  it('uses distinct presets', () => {
    expect(ENGINE_PRESETS.gruff.idleFreq).toBeLessThan(ENGINE_PRESETS.warm.idleFreq);
    expect(ENGINE_PRESETS.smooth.idleFreq).toBeGreaterThan(ENGINE_PRESETS.warm.idleFreq);
    expect(enginePose({ preset: 'gruff' }).freq).not.toBe(enginePose({ preset: 'smooth' }).freq);
  });

  it('blips only on a fresh throttle press', () => {
    expect(shouldBlip(false, true, 1000, 0)).toBe(true);
    expect(shouldBlip(true, true, 1000, 0)).toBe(false);
    expect(shouldBlip(false, true, 1000, 900)).toBe(false);
    expect(shouldBlip(false, false, 1000, 0)).toBe(false);
  });
});
