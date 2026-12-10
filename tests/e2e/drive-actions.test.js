import { test, expect } from '@playwright/test';

async function startDrive(page, id) {
  await page.goto('/?drive=test');
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
  await page.locator('[data-mode="drive"]').click();
  await page.locator(`[data-vehicle="${id}"]`).click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
}

test('Lift has a toggleable fork button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'lift');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-label', 'Raise the forks');
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await page.waitForTimeout(150);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
});

test('the button clears the speedometer at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await startDrive(page, 'lift');
  const button = await page.locator('[data-vehicle-action]').boundingBox();
  const speedo = await page.locator('[data-speedometer]').boundingBox();
  expect(button.x).toBeGreaterThanOrEqual(0);
  expect(button.x + button.width).toBeLessThanOrEqual(320);
  const overlaps = !(button.x + button.width < speedo.x ||
    speedo.x + speedo.width < button.x ||
    button.y + button.height < speedo.y ||
    speedo.y + speedo.height < button.y);
  expect(overlaps).toBe(false);
});

test('the hint pulses once per vehicle', async ({ page }) => {
  await page.goto('/?drive=test');
  await page.evaluate(() => localStorage.removeItem('mw:action-hint'));
  await startDrive(page, 'lift');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('data-vehicle-action-hint', 'true');
  await expect(button).toHaveAttribute('data-vehicle-action-hint', 'false', { timeout: 4000 });
  await page.reload();
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
  await page.locator('[data-mode="drive"]').click();
  await page.locator('[data-vehicle="lift"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-vehicle-action]')).toHaveAttribute('data-vehicle-action-hint', 'false');
});

test('the action does not pause or boost the drive', async ({ page }) => {
  await startDrive(page, 'lift');
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(500);
  const before = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  await page.locator('[data-vehicle-action]').click();
  await page.waitForTimeout(700);
  const after = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  expect(after).toBeGreaterThan(before + 1);
  expect(after - before).toBeLessThan(150);
});

test('Lift loads a part and socket and moves them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'lift');
  const part = page.locator('[data-action-part]');
  const socket = page.locator('[data-action-socket]');
  await expect(part).toHaveCount(1);
  await expect(socket).toHaveCount(1);
  await expect(part).toHaveJSProperty('complete', true);
  await expect(socket).toHaveJSProperty('complete', true);
  expect(await part.evaluate((img) => img.naturalWidth)).toBe(1200);
  expect(await socket.evaluate((img) => img.naturalWidth)).toBe(1200);
  const rest = await part.evaluate((el) => el.style.transform);
  await page.locator('[data-vehicle-action]').click();
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
});

test('Hook swings the front hook, not the boom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'hook');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('aria-label', 'Swing the hook');
  const part = page.locator('[data-action-part]');
  await expect(part).toHaveCount(1);
  await expect(part).toHaveJSProperty('complete', true);
  expect(await part.evaluate((img) => img.naturalWidth)).toBe(1200);
  const rest = await part.evaluate((el) => el.style.transform);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
});

test('Scoop opens the serving window through a clipped frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'scoop');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('aria-label', 'Open the serving window');
  const part = page.locator('[data-action-part]');
  await expect(part).toHaveCount(1);
  await expect(part).toHaveJSProperty('complete', true);
  expect(await part.evaluate((img) => img.naturalWidth)).toBe(1200);
  const clip = page.locator('[data-action-clip]');
  await expect(clip).toHaveCount(1);
  expect(await clip.evaluate((el) => getComputedStyle(el).clipPath)).toContain('inset');
  const rest = await part.evaluate((el) => el.style.transform);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
});

test('Munch dumps its body on the rear hinge', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'munch');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('aria-label', 'Dump the body');
  const part = page.locator('[data-action-part]');
  await expect(part).toHaveCount(1);
  await expect(part).toHaveJSProperty('complete', true);
  expect(await part.evaluate((img) => img.naturalWidth)).toBe(1200);
  expect(await part.evaluate((el) => el.style.transformOrigin)).toBe('5% 55%');
  const rest = await part.evaluate((el) => el.style.transform);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
});

test('Clover opens its engine hood', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'clover');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('aria-label', 'Open the hood');
  const part = page.locator('[data-action-part]');
  await expect(part).toHaveCount(1);
  await expect(part).toHaveJSProperty('complete', true);
  expect(await part.evaluate((img) => img.naturalWidth)).toBe(1200);
  expect(await part.evaluate((el) => el.style.transformOrigin)).toBe('58.33% 35%');
  await expect(page.locator('[data-action-socket]')).toHaveCount(1);
  const rest = await part.evaluate((el) => el.style.transform);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
});

const MORE_BATCH_ONE = ['munch', 'rubble', 'swirl', 'flurry', 'hook', 'rumble'];
for (const id of MORE_BATCH_ONE) {
  test(`${id} action toggles and loads its assets`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await startDrive(page, id);
    const button = page.locator('[data-vehicle-action]');
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
    await expect(page.locator('[data-action-part]')).toHaveCount(1);
    await expect(page.locator('[data-action-socket]')).toHaveCount(1);
    await expect(page.locator('[data-action-part]')).toHaveJSProperty('complete', true);
    await expect(page.locator('[data-action-socket]')).toHaveJSProperty('complete', true);
    await page.waitForTimeout(150);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}

import { VEHICLES, vehicleById } from '../../src/lib/monster-wash/config.js';

const BATCH_TWO = ['grumble', 'spark', 'sarge', 'taxi', 'splash', 'clover', 'rev'];
for (const id of BATCH_TWO) {
  test(`${id} signature action toggles`, async ({ page }) => {
    const action = vehicleById(id).action;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await startDrive(page, id);
    const button = page.locator('[data-vehicle-action]');
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('aria-label', action.label);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
    if (action.part) {
      await expect(page.locator('[data-action-part]')).toHaveCount(1);
      await expect(page.locator('[data-action-socket]')).toHaveCount(1);
      await expect(page.locator('[data-action-part]')).toHaveJSProperty('complete', true);
      await expect(page.locator('[data-action-socket]')).toHaveJSProperty('complete', true);
    } else {
      await expect(page.locator('[data-action-effect]')).toHaveAttribute('data-action-effect', action.effect.kind);
    }
    if (action.effect.kind === 'lights') {
      await expect(page.locator('[data-action-glow]')).toHaveCount(action.effect.anchors.length);
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/\bon\b/);
    }
    await page.waitForTimeout(150);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}

test('Siren lights only flash while the action is active', async ({ page }) => {
  await startDrive(page, 'siren');
  const glow = page.locator('[data-action-glow]').first();
  await expect(glow).not.toHaveClass(/\bon\b/);
  await expect(glow).not.toHaveClass(/\bflash\b/);
  await expect(glow).toHaveCSS('opacity', '0');
  await expect(glow).toHaveCSS('animation-name', 'none');

  await page.locator('[data-vehicle-action]').click();
  await expect(glow).toHaveClass(/\bon\b/);
  await expect(glow).toHaveClass(/\bflash\b/);
  await expect(glow).toHaveCSS('animation-name', /action-flash/);

  await page.waitForTimeout(150);
  await page.locator('[data-vehicle-action]').click();
  await expect(glow).not.toHaveClass(/\bon\b/);
  await expect(glow).not.toHaveClass(/\bflash\b/);
  await expect(glow).toHaveCSS('animation-name', 'none');
});

const BATCH_THREE = ['siren', 'bumble', 'scoop', 'patch', 'doze', 'roam', 'gulp'];
for (const id of BATCH_THREE) {
  test(`${id} signature action toggles`, async ({ page }) => {
    const action = vehicleById(id).action;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await startDrive(page, id);
    const button = page.locator('[data-vehicle-action]');
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('aria-label', action.label);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
    if (action.part) {
      await expect(page.locator('[data-action-part]')).toHaveCount(1);
      await expect(page.locator('[data-action-socket]')).toHaveCount(1);
      await expect(page.locator('[data-action-part]')).toHaveJSProperty('complete', true);
      await expect(page.locator('[data-action-socket]')).toHaveJSProperty('complete', true);
    } else {
      await expect(page.locator('[data-action-effect]')).toHaveAttribute('data-action-effect', action.effect.kind);
    }
    if (action.effect.kind === 'lights' || action.effect.kind === 'interior') {
      await expect(page.locator('[data-action-glow]')).toHaveCount(action.effect.anchors.length);
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/\bon\b/);
    }
    await page.waitForTimeout(150);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}


test('every action icon is 128px and has visible pixels', async ({ page }) => {
  await page.goto('/?seed=7');
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
  for (const vehicle of VEHICLES) {
    const result = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let alpha = 0;
      for (let i = 3; i < data.length; i += 4) alpha += data[i];
      return { width: img.naturalWidth, height: img.naturalHeight, alpha };
    }, vehicle.action.icon);
    expect(result.width, vehicle.id).toBe(128);
    expect(result.height, vehicle.id).toBe(128);
    expect(result.alpha, vehicle.id).toBeGreaterThan(0);
  }
});

test('the action button hides at the finish', async ({ page }) => {
  await startDrive(page, 'lift');
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('[data-vehicle-action]')).toHaveCount(0);
});

test('rapid action taps do not flicker', async ({ page }) => {
  await startDrive(page, 'lift');
  const button = page.locator('[data-vehicle-action]');
  await page.evaluate(() => {
    const el = document.querySelector('[data-vehicle-action]');
    for (let i = 0; i < 3; i += 1) el.click();
  });
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await page.waitForTimeout(150);
  await page.waitForTimeout(150);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
});

test('Swirl rolls the drum surface without rotating the part', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await startDrive(page, 'swirl');
  const part = page.locator('[data-action-part]');
  const canvas = page.locator('[data-drum-roll]');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute('data-drum-roll-active', 'false');
  const rest = await part.evaluate((el) => el.style.transform);
  await page.locator('[data-vehicle-action]').click();
  await expect(canvas).toHaveAttribute('data-drum-roll-active', 'true');
  await expect.poll(async () => Number(await canvas.getAttribute('data-drum-roll-phase'))).toBeGreaterThan(0);
  const first = Number(await canvas.getAttribute('data-drum-roll-phase'));
  await expect.poll(async () => Number(await canvas.getAttribute('data-drum-roll-phase'))).not.toBe(first);
  expect(await part.evaluate((el) => el.style.transform)).toBe(rest);
  const alpha = await canvas.evaluate((el) => {
    const ctx = el.getContext('2d');
    return ctx.getImageData(Math.floor(el.width * 0.4), Math.floor(el.height * 0.28), 1, 1).data[3];
  });
  expect(alpha).toBeGreaterThan(0);
});

test('reduced motion keeps a visible active state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'swirl');
  const button = page.locator('[data-vehicle-action]');
  const canvas = page.locator('[data-drum-roll]');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(canvas).toHaveAttribute('data-drum-roll-active', 'true');
  await expect.poll(async () => Number(await canvas.getAttribute('data-drum-roll-phase'))).toBeGreaterThan(0);
  const phase = await canvas.getAttribute('data-drum-roll-phase');
  const alpha = await canvas.evaluate((el) => {
    const ctx = el.getContext('2d');
    return ctx.getImageData(Math.floor(el.width * 0.4), Math.floor(el.height * 0.28), 1, 1).data[3];
  });
  expect(alpha).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  expect(await canvas.getAttribute('data-drum-roll-phase')).toBe(phase);
});

test('Doze scoops, lifts level and dumps the blade behind its clamp', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'doze');
  const button = page.locator('[data-vehicle-action]');
  await expect(button).toHaveAttribute('aria-label', 'Scoop and dump');
  const part = page.locator('[data-action-part]');
  const clamp = page.locator('[data-action-clamp]');
  await expect(clamp).toHaveCount(1);
  await expect(clamp).toHaveJSProperty('complete', true);
  expect(await part.evaluate((el) => el.style.transformOrigin)).toBe('80% 61%');
  const rest = await part.evaluate((el) => el.style.transform);
  await button.click();
  await expect(button).toHaveAttribute('data-vehicle-action-active', 'true');
  await expect.poll(async () => part.evaluate((el) => el.style.transform)).not.toBe(rest);
  const pose = await part.evaluate((el) => {
    const m = el.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) rotate\(([-\d.]+)deg\)/);
    return m ? { x: Number(m[1]), y: Number(m[2]), angle: Number(m[3]) } : null;
  });
  expect(pose).not.toBeNull();
  expect(pose.y).toBeLessThan(-3);
  expect(pose.angle).toBeGreaterThan(10);
});

test('Doze digs, lifts and dumps through the cycle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await startDrive(page, 'doze');
  await page.locator('[data-vehicle-action]').click();
  const samples = await page.evaluate(async () => {
    const el = document.querySelector('[data-action-part]');
    const out = [];
    const start = performance.now();
    while (performance.now() - start < 1500) {
      if (el.style.transform) out.push(el.style.transform);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    return out;
  });
  expect(samples.some((t) => /translate\(0px, [1-9][\d.]*px\)/.test(t))).toBe(true);
  expect(samples.some((t) => /translate\(0px, -[1-9][\d.]*px\)/.test(t))).toBe(true);
  expect(samples.some((t) => /rotate\(1[0-9](\.\d+)?deg\)/.test(t))).toBe(true);
});

test('effect-only actions emit particles', async ({ page }) => {
  for (const id of ['grumble', 'sarge', 'splash', 'clover']) {
    await startDrive(page, id);
    await page.locator('[data-vehicle-action]').click();
    await expect.poll(async () => Number(await page.locator('[data-drive]').getAttribute('data-fx'))).toBeGreaterThan(0);
  }
});
