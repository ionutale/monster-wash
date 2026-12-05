import { test, expect } from '@playwright/test';

test.describe('PWA offline shell', () => {
  test('Monster Wash boots offline with its art', async ({ page, context }) => {
    test.setTimeout(120000);

    await page.goto('/');
    // The app reloads once when the new worker takes over; retry the check
    // across that navigation rather than racing it.
    await expect(async () => {
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    }).toPass({ timeout: 30000 });

    await context.setOffline(true);
    try {
      const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
      expect(response?.fromServiceWorker()).toBe(true);
      await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('img[data-picker-bg]')).toHaveJSProperty('complete', true);
      await page.locator('[data-vehicle="grumble"]').click();
      await expect(page.locator('[data-phase="idle"]')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('img[data-bg]')).toHaveJSProperty('complete', true);

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible({ timeout: 20000 });
      await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
      await page.locator('[data-mode="drive"]').click();
      await page.locator('[data-vehicle="sarge"]').click();
      await page.waitForFunction(
        () => document.querySelector('[data-drive-ready="true"]'),
        null,
        { timeout: 20000 }
      );
      expect(await page.locator('img.backdrop').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    } finally {
      await context.setOffline(false);
    }
  });
});
