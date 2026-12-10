import { test, expect } from '@playwright/test';

const root = (page) => page.locator('.monster-wash');

async function rubTruck(page, passes = 7) {
  await page.waitForFunction(() => {
    const scene = document.querySelector('[data-ready="true"]');
    const el = document.querySelector('[data-rub-surface]');
    const r = el?.getBoundingClientRect();
    return scene && r && r.width > 10 && r.height > 10;
  });
  const box = await page.locator('[data-rub-surface]').boundingBox();
  const x1 = box.x + box.width * 0.25;
  const x2 = box.x + box.width * 0.75;
  const y1 = box.y + box.height * 0.45;
  const y2 = box.y + box.height * 0.55;
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  for (let i = 0; i < passes; i += 1) {
    await page.mouse.move(i % 2 === 0 ? x2 : x1, i % 3 === 0 ? y1 : y2, { steps: 6 });
  }
  await page.mouse.up();
}

async function startStep(page, tool) {
  await page.waitForFunction(() => !!document.querySelector('[data-ready="true"]'));
  await page.locator(`[data-tool="${tool}"]`).click();
  await expect(root(page)).toHaveAttribute('data-phase', 'working');
}

async function finishStep(page, tool) {
  await startStep(page, tool);
  await rubTruck(page);
  await expect(root(page)).not.toHaveAttribute('data-step', tool, { timeout: 3000 });
}

async function alphaSum(page, selector) {
  return page.locator(selector).evaluate((canvas) => {
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (let i = 3; i < data.length; i += 4) sum += data[i];
    return sum;
  });
}

async function alphaMean(page, selector) {
  return page.locator(selector).evaluate((canvas) => {
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (let i = 3; i < data.length; i += 4) sum += data[i];
    return sum / (canvas.width * canvas.height);
  });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=7');
  await page.locator('[data-vehicle="grumble"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
});

test('plays the five-step wash and replays', async ({ page }) => {
  await page.locator('[data-tool="rinse"]').click({ force: true });
  await expect(root(page)).toHaveAttribute('data-step', 'suds');

  await finishStep(page, 'suds');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub');

  await finishStep(page, 'scrub');
  await expect(root(page)).toHaveAttribute('data-step', 'rinse');

  await finishStep(page, 'rinse');
  await expect(root(page)).toHaveAttribute('data-step', 'dry');

  await finishStep(page, 'dry');
  await expect(root(page)).toHaveAttribute('data-step', 'shine');

  await finishStep(page, 'shine');
  await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 3000 });
  await expect(page.locator('[data-wash-progress]')).toHaveCount(0);

  await expect(page.locator('[data-action="again"]')).toBeVisible();
  await page.locator('[data-action="again"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-washes', '1');
  await expect(page.locator('[data-wash-progress]')).toBeVisible();
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-state', 'active');
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-value', '0.00');
});

test('fills a progress segment for the active wash stage', async ({ page }) => {
  const segments = page.locator('[data-wash-progress] [data-segment]');
  await expect(segments).toHaveCount(5);
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-state', 'active');
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-value', '0.00');
  await expect(page.locator('[data-segment="scrub"]')).toHaveAttribute('data-segment-state', 'locked');

  await startStep(page, 'suds');
  await rubTruck(page, 2);
  await expect.poll(async () => Number(
    await page.locator('[data-segment="suds"]').getAttribute('data-segment-value')
  )).toBeGreaterThan(0);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-state', 'done');
  await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-value', '1.00');
  await expect(page.locator('[data-segment="scrub"]')).toHaveAttribute('data-segment-state', 'active');
  await expect(page.locator('[data-segment="scrub"]')).toHaveAttribute('data-segment-value', '0.00');

  const duration = await page.locator('[data-segment="suds"] .fill')
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(Number.parseFloat(duration)).toBeLessThanOrEqual(0.0001);
});

test('the picker offers every vehicle and Spark is washable', async ({ page }) => {
  await page.goto('/?seed=7');
  await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="grumble"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="spark"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="siren"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="bumble"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="scoop"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="patch"]')).toBeVisible();
  await expect(page.locator('[data-vehicle="sarge"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="rubble"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="taxi"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="rumble"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="splash"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="munch"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="swirl"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="hook"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="clover"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="flurry"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="doze"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="roam"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="lift"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="gulp"]')).toBeAttached();
  await expect(page.locator('[data-vehicle="rev"]')).toBeAttached();
  await expect(page.locator('[data-vehicle]')).toHaveCount(21);

  await page.locator('[data-vehicle="spark"]').click();
  await expect(root(page)).toHaveAttribute('data-vehicle', 'spark');
  await expect(page.locator('[data-truck]')).toHaveAttribute('src', /spark\.webp/);

  await startStep(page, 'suds');
  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('the picker scrolls to the last vehicle at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?seed=7');
  await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible();

  const cards = page.locator('.cards');
  await expect(cards).toHaveCSS('overflow-y', 'auto');

  const rev = page.locator('[data-vehicle="rev"]');
  await rev.scrollIntoViewIfNeeded();
  await expect(rev).toBeVisible();
  await rev.click();

  await expect(root(page)).toHaveAttribute('data-vehicle', 'rev');
  await expect(page.locator('[data-rub-surface]')).toHaveAttribute(
    'aria-label',
    'Rev the monster race car'
  );
});

test('next truck returns to the picker and starts fresh', async ({ page }) => {
  await finishStep(page, 'suds');
  await finishStep(page, 'scrub');
  await finishStep(page, 'rinse');
  await finishStep(page, 'dry');
  await finishStep(page, 'shine');
  await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 3000 });

  await page.locator('[data-action="next"]').click();
  await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible();
  await page.locator('[data-vehicle="spark"]').click();

  await expect(root(page)).toHaveAttribute('data-vehicle', 'spark');
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
});

test('a tap alone does not advance', async ({ page }) => {
  await startStep(page, 'suds');
  await page.waitForTimeout(600);
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-work', '0.00');

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('the tool follows the step', async ({ page }) => {
  await startStep(page, 'suds');
  await expect(page.locator('[data-tool-prop="suds"]')).toBeVisible();
  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });

  await startStep(page, 'scrub');
  await expect(page.locator('[data-tool-prop="scrub"]')).toBeVisible();
});

test('the idle timeout completes a step', async ({ page }) => {
  await startStep(page, 'suds');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 6000 });
});

test('shows a rub hint after idling', async ({ page }) => {
  await startStep(page, 'suds');
  await expect(page.locator('[data-hint="rub"]')).toBeVisible({ timeout: 2000 });
});

test('the tool hint clears the progress strip', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=7');
  await page.locator('[data-vehicle="grumble"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await expect(page.locator('[data-hint="tool"]')).toBeVisible({ timeout: 3000 });
  const strip = await page.locator('[data-wash-progress]').boundingBox();
  const hint = await page.locator('[data-hint="tool"]').boundingBox();
  expect(strip).toBeTruthy();
  expect(hint).toBeTruthy();
  expect(hint.y).toBeGreaterThanOrEqual(strip.y + strip.height - 0.5);
});

test('rapid double tap does not skip', async ({ page }) => {
  await page.locator('[data-tool="suds"]').dblclick();
  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await page.waitForTimeout(600);
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('poking the truck does not stall the idle fallback', async ({ page }) => {
  await startStep(page, 'suds');
  const box = await page.locator('[data-rub-surface]').boundingBox();
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;

  await page.waitForTimeout(1500);
  await page.mouse.click(x, y);
  await page.waitForTimeout(1500);
  await page.mouse.click(x, y);

  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 2500 });
});

test('Suds paints foam under the finger', async ({ page }) => {
  await startStep(page, 'suds');
  await expect.poll(() => alphaSum(page, 'canvas.foam')).toBe(0);
  await rubTruck(page, 2);
  await expect.poll(() => alphaSum(page, 'canvas.foam')).toBeGreaterThan(0);
});

test('Scrub removes dirt', async ({ page }) => {
  await finishStep(page, 'suds');
  await startStep(page, 'scrub');
  const before = await alphaSum(page, 'canvas.dirt');
  expect(before).toBeGreaterThan(0);
  await rubTruck(page, 2);
  await expect.poll(() => alphaSum(page, 'canvas.dirt')).toBeLessThan(before);
});

test('Dry clears droplets', async ({ page }) => {
  await finishStep(page, 'suds');
  await finishStep(page, 'scrub');
  await finishStep(page, 'rinse');
  await startStep(page, 'dry');
  await expect.poll(() => alphaSum(page, 'canvas.detail')).toBeGreaterThan(0);
  const before = await alphaSum(page, 'canvas.detail');
  await rubTruck(page, 2);
  await expect.poll(() => alphaSum(page, 'canvas.detail')).toBeLessThan(before);
});

test('Shine raises the gloss', async ({ page }) => {
  await finishStep(page, 'suds');
  await finishStep(page, 'scrub');
  await finishStep(page, 'rinse');
  await finishStep(page, 'dry');
  await startStep(page, 'shine');
  await rubTruck(page, 2);
  const mid = await page.locator('.gloss').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(mid).toBeGreaterThan(0);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 3000 });
  const final = await page.locator('.gloss').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(final).toBe(1);
});

test('a resize mid-step preserves the surface and stays completable', async ({ page }) => {
  await startStep(page, 'suds');
  await rubTruck(page, 2);
  const before = await alphaMean(page, 'canvas.foam');
  expect(before).toBeGreaterThan(0);

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForFunction(() => window.innerWidth === 768 && window.innerHeight === 1024);
  await page.waitForTimeout(200);
  const after = await alphaMean(page, 'canvas.foam');
  expect(after).toBeLessThanOrEqual(before * 1.25);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('keeps 64px tools at 320px and wraps the dock', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?seed=7');
  await page.locator('[data-vehicle="grumble"]').click();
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

  const strip = await page.locator('[data-wash-progress]').boundingBox();
  expect(strip.x).toBeGreaterThanOrEqual(0);
  expect(strip.x + strip.width).toBeLessThanOrEqual(320);

  const segments = await page.locator('[data-segment]').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: r.width, left: r.left, top: r.top };
    })
  );
  expect(segments).toHaveLength(5);
  const firstToolTop = Math.min(...boxes.map((b) => b.top));
  for (const s of segments) {
    expect(s.w).toBeGreaterThanOrEqual(40);
    expect(s.left).toBeGreaterThanOrEqual(0);
    expect(s.left + s.w).toBeLessThanOrEqual(320);
    expect(s.top).toBeLessThan(firstToolTop);
  }
});

test('loads the painted stage', async ({ page }) => {
  await expect(page.locator('img[data-bg]')).toHaveJSProperty('complete', true);
  const bgWidth = await page.locator('img[data-bg]').evaluate((img) => img.naturalWidth);
  const truckWidth = await page.locator('img[data-truck]').evaluate((img) => img.naturalWidth);
  expect(bgWidth).toBeGreaterThan(0);
  expect(truckWidth).toBeGreaterThan(0);
  await expect(page.locator('[data-rub-surface]')).toBeVisible();
});

test('still plays when the truck art fails to load', async ({ page }) => {
  await page.route('**/art/monster-wash/truck.webp', (route) => route.abort());
  await page.reload();
  await page.locator('[data-vehicle="grumble"]').click();
  await expect(root(page)).toHaveAttribute('data-phase', 'idle');
  await finishStep(page, 'suds');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub');
});

test('rubbing the empty corner does nothing', async ({ page }) => {
  await startStep(page, 'suds');
  const box = await page.locator('[data-rub-surface]').boundingBox();
  const x1 = box.x + 2;
  const y1 = box.y + 2;
  const x2 = box.x + box.width * 0.08;
  const y2 = box.y + box.height * 0.08;
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  for (let i = 0; i < 7; i += 1) {
    await page.mouse.move(i % 2 === 0 ? x2 : x1, i % 2 === 0 ? y2 : y1, { steps: 4 });
  }
  await page.mouse.up();

  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-work', '0.00');
  await expect.poll(() => alphaSum(page, 'canvas.foam')).toBe(0);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('continuous rubbing outlasts the idle timeout', async ({ page }) => {
  await startStep(page, 'suds');
  const box = await page.locator('[data-rub-surface]').boundingBox();
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 0; i < 12; i += 1) {
    await page.mouse.move(x + (i % 2 === 0 ? 2 : -2), y, { steps: 2 });
    await page.waitForTimeout(400);
  }
  await page.mouse.up();

  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('hide/show keeps work and suds', async ({ page }) => {
  await startStep(page, 'suds');
  await rubTruck(page, 2);
  const before = Number(await root(page).getAttribute('data-work'));
  expect(before).toBeGreaterThan(0);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(4500);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  const after = Number(await root(page).getAttribute('data-work'));
  expect(after).toBeGreaterThanOrEqual(before);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('pageshow keeps work', async ({ page }) => {
  await startStep(page, 'suds');
  await rubTruck(page, 2);
  const before = Number(await root(page).getAttribute('data-work'));

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(4500);
  await page.evaluate(() => {
    const event = new Event('pageshow');
    Object.defineProperty(event, 'persisted', { value: true });
    window.dispatchEvent(event);
  });

  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  const after = Number(await root(page).getAttribute('data-work'));
  expect(after).toBeGreaterThanOrEqual(before);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('leaving and re-entering the truck keeps going', async ({ page }) => {
  await startStep(page, 'suds');
  const box = await page.locator('[data-rub-surface]').boundingBox();
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 3 });
  await page.mouse.move(box.x + 2, box.y + 2, { steps: 4 });
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();

  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-step', 'suds');
  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'scrub', { timeout: 3000 });
});

test('restores a rub in progress without losing the suds', async ({ page }) => {
  await finishStep(page, 'suds');
  await startStep(page, 'scrub');
  await rubTruck(page, 2);

  const before = Number(await root(page).getAttribute('data-work'));
  expect(before).toBeGreaterThan(0);
  const dirtBefore = await alphaMean(page, 'canvas.dirt');
  const foam = await page.locator('canvas.foam').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(foam).toBeGreaterThan(0.5);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(root(page)).toHaveAttribute('data-phase', 'working');
  await expect(root(page)).toHaveAttribute('data-step', 'scrub');
  const after = Number(await root(page).getAttribute('data-work'));
  expect(after).toBeGreaterThanOrEqual(before);
  const dirtAfter = await alphaMean(page, 'canvas.dirt');
  expect(dirtAfter).toBeLessThanOrEqual(dirtBefore * 1.1);
  const foamAfter = await page.locator('canvas.foam').evaluate(
    (el) => Number(getComputedStyle(el).opacity)
  );
  expect(foamAfter).toBeGreaterThan(0.5);

  await rubTruck(page);
  await expect(root(page)).toHaveAttribute('data-step', 'rinse', { timeout: 3000 });
});

test('replays twice without stale dirt', async ({ page }) => {
  for (let round = 0; round < 2; round += 1) {
    for (const tool of ['suds', 'scrub', 'rinse', 'dry', 'shine']) {
      await finishStep(page, tool);
    }
    await expect(root(page)).toHaveAttribute('data-phase', 'victory', { timeout: 3000 });
    await page.locator('[data-action="again"]').click();
    await expect(root(page)).toHaveAttribute('data-washes', String(round + 1));
    await expect(root(page)).toHaveAttribute('data-step', 'suds');
  }
});
