import { test, expect } from '@playwright/test';

test('settings panel controls volumes and language', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));

  await page.locator('[data-action="settings"]').click();
  const panel = page.locator('[data-settings]');
  await expect(panel).toBeVisible();
  await expect(panel.locator('input[data-setting="master"]')).toBeVisible();
  await expect(panel.locator('input[data-setting="music"]')).toBeVisible();
  await expect(panel.locator('input[data-setting="sfx"]')).toBeVisible();
  await expect(panel.locator('[data-language]')).toHaveCount(6);

  await panel.locator('input[data-setting="master"]').evaluate((input) => {
    input.value = '50';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(panel.locator('.slider-row').first()).toContainText('50%');

  await panel.locator('[data-language="it"]').click();
  await expect(page.locator('#picker-title')).toContainText('Chi si lava?');
  await expect(panel.locator('[data-language="it"]')).toHaveAttribute('aria-pressed', 'true');

  await panel.locator('[data-action="settings-done"]').click();
  await expect(panel).toHaveCount(0);

  await page.reload();
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
  await expect(page.locator('#picker-title')).toContainText('Chi si lava?');
  await page.locator('[data-action="settings"]').click();
  await expect(page.locator('input[data-setting="master"]')).toHaveValue('50');
  await expect(page.locator('[data-language="it"]')).toHaveAttribute('aria-pressed', 'true');
});
