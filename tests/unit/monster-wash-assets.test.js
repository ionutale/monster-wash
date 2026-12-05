import { describe, it, expect } from 'vitest';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const art = join(process.cwd(), 'static', 'art', 'monster-wash');
const webp = (name) => {
  const head = readFileSync(join(art, name)).subarray(0, 12);
  expect(head.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(head.subarray(8, 12).toString('ascii')).toBe('WEBP');
};

describe('monster wash art pack', () => {
  it('ships a background, two vehicles and their masks', () => {
    for (const name of [
      'background.webp',
      'truck.webp', 'truck-mask.png',
      'spark.webp', 'spark-mask.png',
      'siren.webp', 'siren-mask.png',
      'bumble.webp', 'bumble-mask.png',
      'scoop.webp', 'scoop-mask.png',
      'patch.webp', 'patch-mask.png',
      'sarge.webp', 'sarge-mask.png',
      'rubble.webp', 'rubble-mask.png'
    ]) {
      expect(existsSync(join(art, name)), name).toBe(true);
    }
  });

  it('keeps the painted art within budget', () => {
    webp('background.webp');
    webp('truck.webp');
    webp('spark.webp');
    webp('siren.webp');
    webp('bumble.webp');
    webp('scoop.webp');
    webp('patch.webp');
    webp('sarge.webp');
    webp('rubble.webp');
    expect(statSync(join(art, 'background.webp')).size).toBeLessThanOrEqual(350 * 1024);
    expect(statSync(join(art, 'truck.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'spark.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'siren.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'bumble.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'scoop.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'patch.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'sarge.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'rubble.webp')).size).toBeLessThanOrEqual(300 * 1024);
    expect(statSync(join(art, 'truck-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'spark-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'siren-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'bumble-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'scoop-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'patch-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'sarge-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
    expect(statSync(join(art, 'rubble-mask.png')).size).toBeLessThanOrEqual(60 * 1024);
  });
});
