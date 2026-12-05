import { describe, it, expect } from 'vitest';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const staticRoot = join(process.cwd(), 'static');
const art = join(staticRoot, 'art', 'monster-wash');
const resolve = (name) =>
  name.startsWith('/art/') ? join(staticRoot, name.slice(1)) : join(art, name);
const webp = (name) => {
  const head = readFileSync(resolve(name)).subarray(0, 12);
  expect(head.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(head.subarray(8, 12).toString('ascii')).toBe('WEBP');
};

const SIDE_IDS = ['grumble', 'spark', 'siren', 'bumble', 'scoop', 'patch', 'sarge', 'rubble'];

describe('monster wash art pack', () => {
  it('ships a background, all vehicle masks and the drive art', () => {
    const names = [
      'background.webp',
      'truck.webp', 'truck-mask.png',
      'spark.webp', 'spark-mask.png',
      'siren.webp', 'siren-mask.png',
      'bumble.webp', 'bumble-mask.png',
      'scoop.webp', 'scoop-mask.png',
      'patch.webp', 'patch-mask.png',
      'sarge.webp', 'sarge-mask.png',
      'rubble.webp', 'rubble-mask.png',
      '/art/drive/cardboard.webp',
      ...SIDE_IDS.map((id) => `/art/drive/${id}-side.webp`)
    ];
    for (const name of names) {
      expect(existsSync(resolve(name)), name).toBe(true);
    }
  });

  it('keeps the painted art within budget', () => {
    webp('/art/drive/cardboard.webp');
    for (const id of SIDE_IDS) webp(`/art/drive/${id}-side.webp`);
    for (const name of [
      'background.webp', 'truck.webp', 'spark.webp', 'siren.webp',
      'bumble.webp', 'scoop.webp', 'patch.webp', 'sarge.webp', 'rubble.webp'
    ]) webp(name);

    expect(statSync(resolve('background.webp')).size).toBeLessThanOrEqual(350 * 1024);
    expect(statSync(resolve('/art/drive/cardboard.webp')).size).toBeLessThanOrEqual(300 * 1024);
    for (const id of SIDE_IDS) {
      expect(statSync(resolve(`/art/drive/${id}-side.webp`)).size).toBeLessThanOrEqual(200 * 1024);
    }
    for (const name of ['truck.webp', 'spark.webp', 'siren.webp', 'bumble.webp', 'scoop.webp', 'patch.webp', 'sarge.webp', 'rubble.webp']) {
      expect(statSync(resolve(name)).size).toBeLessThanOrEqual(300 * 1024);
    }
    for (const name of ['truck-mask.png', 'spark-mask.png', 'siren-mask.png', 'bumble-mask.png', 'scoop-mask.png', 'patch-mask.png', 'sarge-mask.png', 'rubble-mask.png']) {
      expect(statSync(resolve(name)).size).toBeLessThanOrEqual(60 * 1024);
    }
  });
});
