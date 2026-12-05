import { test, expect } from '@playwright/test';

test.describe('PWA offline shell', () => {
  test('shows an update toast with reload and cancel', async ({ page }) => {
    await page.goto('/');
    await expect(async () => {
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    }).toPass({ timeout: 30000 });
    await page.waitForTimeout(300);

    await expect(page.locator('[data-update-toast]')).toHaveCount(0);
    await page.evaluate(() => {
      navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));
    });
    const toast = page.locator('[data-update-toast]');
    await expect(toast).toBeVisible();
    await expect(page.locator('[data-action="update-reload"]')).toBeVisible();

    await page.locator('[data-action="update-cancel"]').click();
    await expect(toast).toHaveCount(0);
  });

  test('Monster Wash boots offline with its art', async ({ page, context }) => {
    test.setTimeout(120000);

    await page.goto('/');
    // The worker takes over without reloading the page; wait for control.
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
