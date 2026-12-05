import { test, expect } from '@playwright/test';

test('drive mode launches with the chosen vehicle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?drive=test');
  await page.locator('[data-mode="drive"]').click();
  await expect(page.locator('#picker-title')).toContainText(/drive/i);
  await page.locator('[data-vehicle="siren"]').click();
  await expect(page.locator('[data-drive]')).toBeVisible();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));

  const startX = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const movedX = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  expect(movedX).toBeGreaterThan(startX + 30);
});

test('brake slows the truck', async ({ page }) => {
  await page.goto('/?drive=test');
  await page.locator('[data-mode="drive"]').click();
  await page.locator('[data-vehicle="bumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.waitForTimeout(1500);
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1500);
  const speed = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerup');
  expect(speed).toBeLessThan(2);
});
