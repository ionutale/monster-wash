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
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/on/);
    }
    await page.waitForTimeout(150);
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}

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
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/on/);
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

test('reduced motion keeps a visible active state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startDrive(page, 'swirl');
  const button = page.locator('[data-vehicle-action]');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => page.locator('[data-action-part]').evaluate((el) => el.style.transform)).toContain('rotate(45deg)');
});

test('effect-only actions emit particles', async ({ page }) => {
  for (const id of ['grumble', 'sarge', 'splash', 'clover']) {
    await startDrive(page, id);
    await page.locator('[data-vehicle-action]').click();
    await expect.poll(async () => Number(await page.locator('[data-drive]').getAttribute('data-fx'))).toBeGreaterThan(0);
  }
});
