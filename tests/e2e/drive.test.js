import { test, expect } from '@playwright/test';

async function enterDrive(page) {
  await page.waitForFunction(() => document.querySelector('[data-hydrated]'));
  await page.locator('[data-mode="drive"]').click();
}

test('drive mode launches with the chosen vehicle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?drive=test');
  await enterDrive(page);
  await expect(page.locator('#picker-title')).toContainText(/drive/i);
  await page.locator('[data-vehicle="siren"]').click();
  await expect(page.locator('[data-drive]')).toBeVisible();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('img[data-side]')).toHaveAttribute('src', /siren-side\.webp/);
  await expect(page.locator('[data-wheel]')).toHaveCount(2);
  const wheel = page.locator('[data-wheel]').first();
  const wheelBefore = await wheel.evaluate((el) => el.style.transform);
  const restAngle = Number((wheelBefore.match(/rotate\(([-\d.e]+)rad\)/) ?? [])[1] ?? 0);
  expect(Math.abs(restAngle)).toBeLessThan(0.05);

  const startX = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  await page.waitForTimeout(1200);
  const idleX = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  expect(idleX).toBeLessThan(5);
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const movedX = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  const wheelAfter = await wheel.evaluate((el) => el.style.transform);
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  expect(movedX).toBeGreaterThan(startX + 30);
  expect(wheelAfter).toMatch(/rotate\(/);
  expect(wheelAfter).not.toBe(wheelBefore);
});

test('brake slows the truck', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="bumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const moving = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  expect(moving).toBeGreaterThan(20);
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const speed = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  const wheelStopped = await page.locator('[data-wheel]').first().evaluate((el) => el.style.transform);
  await page.waitForTimeout(250);
  const wheelStillStopped = await page.locator('[data-wheel]').first().evaluate((el) => el.style.transform);
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerup');
  expect(speed).toBeLessThan(2);
  expect(wheelStillStopped).toBe(wheelStopped);
});

test('speedometer follows the truck speed', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="siren"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  const gauge = page.locator('[data-speedometer]');
  await expect(gauge).toBeVisible();
  expect(Number(await gauge.getAttribute('data-speed'))).toBeLessThan(1);

  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1400);
  const moving = Number(await gauge.getAttribute('data-speed'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');

  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const stopped = Number(await gauge.getAttribute('data-speed'));
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerup');

  expect(moving).toBeGreaterThan(10);
  expect(stopped).toBeLessThan(2);
});

test('mud sinks the wheels and dirties the truck', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="siren"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForFunction(
    () => Number(document.querySelector('[data-drive]').dataset.driveDirt) > 0.05,
    null,
    { timeout: 10000 }
  );
  const data = await page.locator('[data-drive]').evaluate((el) => ({
    dirt: Number(el.dataset.driveDirt),
    sink: Number(el.dataset.driveSink)
  }));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  expect(data.dirt).toBeGreaterThan(0.05);
  expect(data.sink).toBeGreaterThan(0);
});

test('hands-free cruise finishes the test course and can switch to the wash', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="patch"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });
  const viewport = page.viewportSize();
  const box = await page.locator('.vehicle-layer').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  await page.locator('[data-action="wash-this-truck"]').click();
  await expect(page.locator('.monster-wash')).toBeVisible();
  await expect(page.locator('.monster-wash')).toHaveAttribute('data-vehicle', 'patch');
});

test('garage returns to the picker mid-run', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="grumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.locator('[data-action="garage"]').click();
  await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible();
  await expect(page.locator('[data-mode="drive"]')).toHaveAttribute('aria-pressed', 'true');
});

test('reduced motion still finishes the drive', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="bumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.drive-scene canvas')).toHaveCount(2);
});

test('GO outruns cruise and releasing the brake resumes', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="siren"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.waitForTimeout(1500);
  const cruise = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));

  await page.locator('[data-pedal="go"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const fast = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');

  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerdown');
  await page.waitForTimeout(1200);
  const stopped = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));
  await page.locator('[data-pedal="brake"]').dispatchEvent('pointerup');

  await page.waitForTimeout(4500);
  const rolling = Number(await page.locator('[data-drive]').getAttribute('data-drive-speed'));

  expect(fast).toBeGreaterThan(cruise + 20);
  expect(stopped).toBeLessThan(2);
  expect(rolling).toBeGreaterThan(20);
});

test('drive again restarts from the start line', async ({ page }) => {
  await page.goto('/?drive=test');
  await enterDrive(page);
  await page.locator('[data-vehicle="patch"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });

  await page.locator('[data-action="drive-again"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  const x = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  expect(x).toBeLessThan(50);
});
