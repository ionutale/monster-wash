import { test, expect } from '@playwright/test';

const root = (page) => page.locator('.monster-wash');

async function dragTruck(page) {
  const box = await page.locator('[data-scrub-surface]').boundingBox();
  const x = box.x + box.width * 0.35;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 20, { steps: 6 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=7');
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
});

test('plays the five-step wash and replays', async ({ page }) => {
  // A locked tool is aria-disabled but still gives a playful nudge; force the
  // tap past Playwright's enabled check to exercise the child's real gesture.
  await page.locator('[data-tool="rinse"]').click({ force: true });
  await expect(root(page)).toHaveAttribute('data-step', 'suds');

  await page.locator('[data-tool="suds"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2000 });

  await page.locator('[data-tool="scrub"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'scrubbing');
  await dragTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'rinse', { timeout: 2500 });

  await page.locator('[data-tool="rinse"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'dry', { timeout: 2000 });
  await page.locator('[data-tool="dry"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'shine', { timeout: 2000 });
  await page.locator('[data-tool="shine"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 2000 });

  await expect(page.locator('[data-action="again"]')).toBeVisible();
  await page.locator('[data-action="again"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-washes', '1');
});

test('scrub finishes without a drag', async ({ page }) => {
  await page.locator('[data-tool="suds"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2000 });
  await page.locator('[data-tool="scrub"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'rinse', { timeout: 2500 });
});

test('a rapid double tap advances one step only', async ({ page }) => {
  await page.locator('[data-tool="suds"]').dblclick();
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2000 });
  await page.waitForTimeout(600);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub');
});

test('keeps 64px tools at 320px and wraps the dock', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?seed=7');
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await expect(page.locator('[data-tool="suds"]')).toBeVisible();
  const boxes = await page.locator('[data-tool]').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, top: r.top, left: r.left };
    })
  );
  expect(boxes).toHaveLength(5);
  for (const b of boxes) {
    expect(b.w).toBeGreaterThanOrEqual(64);
    expect(b.h).toBeGreaterThanOrEqual(64);
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.left + b.w).toBeLessThanOrEqual(320);
    expect(b.top + b.h).toBeLessThanOrEqual(568);
  }
  expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBeGreaterThan(1);
});

test('loads the painted stage', async ({ page }) => {
  await expect(page.locator('img[data-bg]')).toHaveJSProperty('complete', true);
  const bgWidth = await page.locator('img[data-bg]').evaluate((img) => img.naturalWidth);
  const truckWidth = await page.locator('img[data-truck]').evaluate((img) => img.naturalWidth);
  expect(bgWidth).toBeGreaterThan(0);
  expect(truckWidth).toBeGreaterThan(0);
  await expect(page.locator('[data-scrub-surface]')).toBeVisible();
});

test('still plays when the truck art fails to load', async ({ page }) => {
  await page.route('**/art/monster-wash/truck.webp', (route) => route.abort());
  await page.reload();
  await page.locator('[data-tool="suds"]').click();
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2000 });
});

test('shows a tool hint after idling', async ({ page }) => {
  await expect(page.locator('[data-hint="tool"]')).toBeVisible({ timeout: 4000 });
});

test('re-arms a step after the tab is hidden and shown', async ({ page }) => {
  // Use the full 2.2s suds beat so the assertion can observe the re-armed step
  // before it advances, instead of racing the 350ms reduced-motion beat.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-tool="suds"]').click({ force: true });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('replays twice without stale dirt', async ({ page }) => {
  for (let round = 0; round < 2; round += 1) {
    await page.locator('[data-tool="suds"]').click();
    await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2000 });
    await page.locator('[data-tool="scrub"]').click();
    await dragTruck(page);
    await expect(root(page)).toHaveAttribute('data-step', 'rinse', { timeout: 2500 });
    await page.locator('[data-tool="rinse"]').click();
    await expect(root(page)).toHaveAttribute('data-step', 'dry', { timeout: 2000 });
    await page.locator('[data-tool="dry"]').click();
    await expect(root(page)).toHaveAttribute('data-step', 'shine', { timeout: 2000 });
    await page.locator('[data-tool="shine"]').click();
    await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 3000 });
    await page.locator('[data-action="again"]').click();
    await expect(root(page)).toHaveAttribute('data-washes', String(round + 1));
    await expect(root(page)).toHaveAttribute('data-step', 'suds');
  }
});

test('restores a scrub in progress without losing the suds', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-tool="suds"]').click({ force: true });
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 4000 });
  await page.locator('[data-tool="scrub"]').click({ force: true });
  await expect(root(page)).toHaveAttribute('data-phase', 'scrubbing');
  await page.waitForTimeout(700);

  const before = await page.locator('canvas.foam').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(before).toBeGreaterThan(0.5);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(root(page)).toHaveAttribute('data-phase', 'scrubbing');
  await page.waitForTimeout(600);
  const after = await page.locator('canvas.foam').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(after).toBeGreaterThan(0.5);
});

test('a persisted pageshow re-arms a paused wash', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-tool="suds"]').click({ force: true });

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(2500);

  await page.evaluate(() => {
    const event = new Event('pageshow');
    Object.defineProperty(event, 'persisted', { value: true });
    window.dispatchEvent(event);
  });

  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 4000 });
});
