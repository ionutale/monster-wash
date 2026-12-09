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
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}

import { vehicleById } from '../../src/lib/monster-wash/config.js';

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
    } else {
      await expect(page.locator('[data-action-effect]')).toHaveAttribute('data-action-effect', action.effect.kind);
    }
    if (action.effect.kind === 'lights') {
      await expect(page.locator('[data-action-glow]')).toHaveCount(action.effect.anchors.length);
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/on/);
    }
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
    } else {
      await expect(page.locator('[data-action-effect]')).toHaveAttribute('data-action-effect', action.effect.kind);
    }
    if (action.effect.kind === 'lights' || action.effect.kind === 'interior') {
      await expect(page.locator('[data-action-glow]')).toHaveCount(action.effect.anchors.length);
      await expect(page.locator('[data-action-glow]').first()).toHaveClass(/on/);
    }
    await button.click();
    await expect(button).toHaveAttribute('data-vehicle-action-active', 'false');
  });
}
