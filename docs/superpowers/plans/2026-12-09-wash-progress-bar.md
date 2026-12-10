# Wash Stage Progress Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show five progress segments above the wash tool dock, one per stage, with the active stage filling live as the child rubs.

**Architecture:** A pure `washProgress(state)` helper turns the existing wash state (`index`, `phase`, `work`) into five `{ id, state, value }` segments. A new `WashProgress.svelte` renders them as labelled progressbars inside `ToolDock`, above the tool grid, so the strip mounts and unmounts with the dock.

**Tech Stack:** Svelte 5 runes, SvelteKit 3, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-wash-progress-bar-design.md`

## Global Constraints

- Ages 2–5, portrait, no fail state; the bar only shows progress, it never gates or times anything.
- Must fit at 320×568; the dock wraps to three columns at ≤360 px and the strip stays one row.
- Reduced motion removes all strip transitions.
- All copy in six locales: en, it, ro, de, fr, zh.
- Use `pnpm`; `#lib` is the source alias; no `$lib`.
- No changes to rub distances, stage order, idle fallback, sounds or victory flow.

## Review Focus

- A rub that crosses the finish threshold mid-gesture: the finished segment must read 100 and the next must read 0, never a stuck partial fill. Tested in Task 3.
- Replay or a new vehicle pick: the strip must reset to the first segment active at 0 with no leftover green. Tested in Task 3 through the existing replay flow.
- Victory: the strip must unmount with the dock, leaving no empty band above the victory bar. Tested in Task 3.
- 320 px with the three-column dock wrap: five segments in one row, inside the viewport, above the tools. Tested in Task 3.
- Locale switch and reduced motion: the group label must follow the locale and the fill transition must be `0s`. Tested in Task 2 (label) and Task 3 (transition).

---

### Task 1: Progress model

**Files:**
- Modify: `src/lib/monster-wash/washMachine.js`
- Test: `tests/unit/monster-wash-state.test.js`
- Test: `tests/behavioral/monster-wash.test.js`

**Interfaces:**
- Consumes: `STEPS` from `config.js`; wash state shape from `createWash()`.
- Produces: `washProgress(state) -> Array<{ id: string, state: 'done'|'active'|'locked', value: number }>`, always five entries in `STEPS` order.

- [ ] **Step 1: Write the failing unit tests**

Add `washProgress` to the import list in `tests/unit/monster-wash-state.test.js`, then append this block:

```js
describe('wash progress', () => {
  it('starts with only Suds active at zero', () => {
    const progress = washProgress(createWash(7));
    expect(progress.map((s) => s.id)).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    expect(progress[0]).toEqual({ id: 'suds', state: 'active', value: 0 });
    for (const segment of progress.slice(1)) {
      expect(segment.state).toBe('locked');
      expect(segment.value).toBe(0);
    }
  });

  it('maps current work onto the active segment', () => {
    const working = addWork(tapTool(createWash(7), 'suds'), 0.4);
    const progress = washProgress(working);
    expect(progress[0]).toEqual({ id: 'suds', state: 'active', value: 0.4 });
    expect(progress[1].state).toBe('locked');
  });

  it('marks a finished stage done and activates the next at zero', () => {
    const finished = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    const progress = washProgress(finished);
    expect(progress[0]).toEqual({ id: 'suds', state: 'done', value: 1 });
    expect(progress[1]).toEqual({ id: 'scrub', state: 'active', value: 0 });
    expect(progress[2].state).toBe('locked');
  });

  it('clamps junk and overflow work to 0..1', () => {
    const working = tapTool(createWash(7), 'suds');
    expect(washProgress({ ...working, work: 1.4 })[0].value).toBe(1);
    expect(washProgress({ ...working, work: -0.3 })[0].value).toBe(0);
    expect(washProgress({ ...working, work: Number.NaN })[0].value).toBe(0);
  });

  it('reports every segment done at victory', () => {
    let w = createWash(7);
    for (const step of STEPS) {
      w = finishStep(addWork(tapTool(w, step.id), 1));
    }
    expect(w.phase).toBe('victory');
    for (const segment of washProgress(w)) {
      expect(segment.state).toBe('done');
      expect(segment.value).toBe(1);
    }
  });
});
```

- [ ] **Step 2: Run the unit tests to verify they fail**

Run: `pnpm vitest run tests/unit/monster-wash-state.test.js`

Expected: FAIL — the module has no export named `washProgress`.

- [ ] **Step 3: Implement `washProgress` in `src/lib/monster-wash/washMachine.js`**

Append after `instructionKey`:

```js
// Five segments for the dock strip. A finished stage is always full, the
// current stage carries the live rub, and later stages stay empty.
export function washProgress(state) {
  return STEPS.map((step, index) => {
    if (state.phase === 'victory' || index < state.index) {
      return { id: step.id, state: 'done', value: 1 };
    }
    if (index > state.index) {
      return { id: step.id, state: 'locked', value: 0 };
    }
    const raw = state.phase === 'working' ? state.work : 0;
    const value = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
    return { id: step.id, state: 'active', value };
  });
}
```

- [ ] **Step 4: Run the unit tests to verify they pass**

Run: `pnpm vitest run tests/unit/monster-wash-state.test.js`

Expected: PASS, including the five new tests.

- [ ] **Step 5: Add the full-play-through assertion**

In `tests/behavioral/monster-wash.test.js`, import `washProgress` and add:

```js
it('fills each progress stage in order and finishes all green', () => {
  let w = createWash(7);
  expect(washProgress(w).map((s) => s.state)).toEqual([
    'active', 'locked', 'locked', 'locked', 'locked'
  ]);

  for (const step of STEPS) {
    w = addWork(tapTool(w, step.id), 0.5);
    expect(washProgress(w).find((s) => s.id === step.id)).toEqual({
      id: step.id, state: 'active', value: 0.5
    });
    w = finishStep(addWork(w, 1));
    expect(washProgress(w).find((s) => s.id === step.id)).toEqual({
      id: step.id, state: 'done', value: 1
    });
  }

  expect(washProgress(w).every((s) => s.state === 'done' && s.value === 1)).toBe(true);
});
```

- [ ] **Step 6: Run the behavioral test to verify it passes**

Run: `pnpm vitest run tests/behavioral/monster-wash.test.js`

Expected: PASS, 3 tests.

- [ ] **Step 7: Commit**

```bash
git add src/lib/monster-wash/washMachine.js tests/unit/monster-wash-state.test.js tests/behavioral/monster-wash.test.js
git commit -m "feat(monster-wash): model per-stage wash progress"
```

---

### Task 2: Progress strip and dock integration

**Files:**
- Create: `src/lib/monster-wash/WashProgress.svelte`
- Modify: `src/lib/monster-wash/ToolDock.svelte`
- Modify: `src/lib/stores/locale-extra.js`
- Test: `tests/behavioral/wash-progress.test.js`
- Test: `tests/unit/monster-wash-locale.test.js`

**Interfaces:**
- Consumes: `washProgress(state)` from Task 1; `wash` prop already passed to `ToolDock`.
- Produces: `WashProgress.svelte` with prop `wash`; DOM hooks `data-wash-progress`, `data-segment`, `data-segment-state`, `data-segment-value`.

- [ ] **Step 1: Write the failing component test**

Create `tests/behavioral/wash-progress.test.js`:

```js
import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';
import WashProgress from '../../src/lib/monster-wash/WashProgress.svelte';
import { locale } from '../../src/lib/stores/locale.js';
import {
  createWash, tapTool, addWork, finishStep
} from '../../src/lib/monster-wash/washMachine.js';

const segment = (container, id) => container.querySelector(`[data-segment="${id}"]`);

describe('wash progress strip', () => {
  beforeEach(() => locale.set('en'));

  it('renders five labelled segments in stage order', () => {
    const { container } = render(WashProgress, { wash: createWash(7) });
    const ids = [...container.querySelectorAll('[data-segment]')].map((el) => el.dataset.segment);
    expect(ids).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    expect(container.querySelector('[data-wash-progress]')).toHaveAccessibleName('Wash progress');

    expect(segment(container, 'suds')).toHaveAttribute('data-segment-state', 'active');
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '0.00');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '0');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-state', 'locked');
    expect(segment(container, 'scrub')).toHaveAttribute('aria-valuenow', '0');
  });

  it('fills the active segment from work', () => {
    const working = addWork(tapTool(createWash(7), 'suds'), 0.4);
    const { container } = render(WashProgress, { wash: working });
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '0.40');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '40');
    expect(segment(container, 'suds').querySelector('.fill')).toHaveStyle({ width: '40%' });
  });

  it('marks a finished stage done and activates the next', () => {
    const finished = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    const { container } = render(WashProgress, { wash: finished });
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-state', 'done');
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '1.00');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '100');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-state', 'active');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-value', '0.00');
  });

  it('translates the group label', () => {
    locale.set('it');
    const { container } = render(WashProgress, { wash: createWash(7) });
    expect(container.querySelector('[data-wash-progress]'))
      .toHaveAccessibleName('Avanzamento del lavaggio');
  });
});
```

- [ ] **Step 2: Run the component test to verify it fails**

Run: `pnpm vitest run tests/behavioral/wash-progress.test.js`

Expected: FAIL — cannot resolve `WashProgress.svelte`.

- [ ] **Step 3: Add the `mwProgress` copy to all six locales**

In `src/lib/stores/locale-extra.js`, add one line after each locale's `mwAllClean`:

```js
mwProgress: 'Wash progress',            // en
mwProgress: 'Avanzamento del lavaggio', // it
mwProgress: 'Progresul spălării',       // ro
mwProgress: 'Waschfortschritt',         // de
mwProgress: 'Progression du lavage',    // fr
mwProgress: '清洗进度',                  // zh
```

Then add to `tests/unit/monster-wash-locale.test.js`:

```js
it('has the progress label in all six locales', () => {
  const expected = {
    en: 'Wash progress',
    it: 'Avanzamento del lavaggio',
    ro: 'Progresul spălării',
    de: 'Waschfortschritt',
    fr: 'Progression du lavage',
    zh: '清洗进度'
  };
  for (const [code, text] of Object.entries(expected)) {
    expect(translations[code].mwProgress, code).toBe(text);
  }
});
```

- [ ] **Step 4: Create `src/lib/monster-wash/WashProgress.svelte`**

```svelte
<script>
  import { _ } from '#lib/stores/locale.js';
  import { STEPS } from './config.js';
  import { washProgress } from './washMachine.js';

  let { wash } = $props();
  const segments = $derived(washProgress(wash));
</script>

<div class="progress" data-wash-progress role="group" aria-label={$_('mwProgress')}>
  {#each STEPS as step, index (step.id)}
    {@const segment = segments[index]}
    <div
      class="track"
      role="progressbar"
      aria-label={$_(step.key)}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(segment.value * 100)}
      data-segment={step.id}
      data-segment-state={segment.state}
      data-segment-value={segment.value.toFixed(2)}
    >
      <span
        class="fill"
        class:done={segment.state === 'done'}
        style:width={`${segment.value * 100}%`}
        aria-hidden="true"
      ></span>
    </div>
  {/each}
</div>

<style>
  .progress {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    width: 100%;
  }
  .track {
    position: relative;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.45);
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #ffe082;
    transition: background-color 220ms ease;
  }
  .fill.done { background: #6ee7b7; }
  @media (prefers-reduced-motion: reduce) {
    .fill { transition: none; }
  }
</style>
```

- [ ] **Step 5: Integrate into `src/lib/monster-wash/ToolDock.svelte`**

Import `WashProgress` and render it as the first child of `.dock`:

```svelte
<div class="dock" role="group" aria-label={$_('monsterWash')}>
  <WashProgress {wash} />
  <div class="tools">
    {#each STEPS as step (step.id)}
      {@const state = toolState(wash, step.id)}
      <div class="slot" class:active={state === 'active'}>
        <ToolButton {step} {state} {onTap} />
        {#if showHint && state === 'active'}
          <span class="hint-hand" data-hint="tool" aria-hidden="true">
            <GhostHand mode="tap" />
          </span>
        {/if}
      </div>
    {/each}
  </div>
</div>
```

Change `.dock` to a column flex box and move the grid rules onto `.tools`:

```css
.dock {
  position: relative;
  z-index: 5;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 10px calc(10px + var(--safe-bottom));
  background:
    linear-gradient(180deg, rgba(43, 16, 48, 0.94), rgba(24, 8, 28, 0.98));
  border-top: 2px solid var(--mw-tray-rim, #ff4fa3);
  box-shadow: 0 -10px 28px rgba(0, 0, 0, 0.45), 0 -2px 18px rgba(255, 79, 163, 0.3);
}
.tools {
  display: grid;
  grid-template-columns: repeat(5, var(--touch-min));
  justify-content: center;
  gap: 8px;
}
```

Keep the existing `.slot` and `.hint-hand` rules. Change the two media queries to target `.tools`:

```css
@media (max-width: 360px) {
  .tools { grid-template-columns: repeat(3, var(--touch-min)); }
}
@media (min-width: 700px) {
  .dock { --touch-min: 88px; }
}
```

- [ ] **Step 6: Run the component and locale tests to verify they pass**

Run: `pnpm vitest run tests/behavioral/wash-progress.test.js tests/unit/monster-wash-locale.test.js`

Expected: PASS, 5 tests.

- [ ] **Step 7: Run svelte-check**

Run: `pnpm check`

Expected: `0 errors and 0 warnings`.

- [ ] **Step 8: Commit**

```bash
git add src/lib/monster-wash/WashProgress.svelte src/lib/monster-wash/ToolDock.svelte src/lib/stores/locale-extra.js tests/behavioral/wash-progress.test.js tests/unit/monster-wash-locale.test.js
git commit -m "feat(monster-wash): show a progress segment per wash stage"
```

---

### Task 3: Browser coverage and visual gate

**Files:**
- Modify: `tests/e2e/monster-wash.test.js`
- Modify: `docs/superpowers/specs/2026-12-09-wash-progress-bar-design.md`

**Interfaces:**
- Consumes: the DOM hooks and dock integration from Task 2.
- Produces: browser proof of live fill, reset, victory hide and 320 px fit.

- [ ] **Step 1: Add the live-fill browser test**

In `tests/e2e/monster-wash.test.js`, after the `plays the five-step wash and replays` test:

```js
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
  expect(duration).toBe('0s');
});
```

- [ ] **Step 2: Extend the victory/replay test**

In `plays the five-step wash and replays`, after the victory assertion and before clicking again:

```js
await expect(page.locator('[data-wash-progress]')).toHaveCount(0);
```

After the replay assertions:

```js
await expect(page.locator('[data-wash-progress]')).toBeVisible();
await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-state', 'active');
await expect(page.locator('[data-segment="suds"]')).toHaveAttribute('data-segment-value', '0.00');
```

- [ ] **Step 3: Extend the 320 px dock test**

In `keeps 64px tools at 320px and wraps the dock`, before the closing `});`:

```js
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
```

- [ ] **Step 4: Build and run the browser tests**

Run:

```bash
pnpm build && PLAYWRIGHT_PORT=4273 pnpm exec playwright test tests/e2e/monster-wash.test.js -g "progress segment|five-step wash|64px tools"
```

Expected: PASS, 3 tests. If the live-fill test fails, check that `ToolDock` renders `WashProgress` before `.tools` and that `washProgress` is imported.

- [ ] **Step 5: Check the strip visually at both sizes**

Start `pnpm preview --port 4173`, open `/?seed=7` at 320×568 and 390×844, pick Grumble, tap Soap and drag halfway. Confirm:

- Five segments in one row, above the tools, inside the viewport.
- The Soap segment is part amber and the rest are empty.
- Finishing Soap turns it green and leaves Scrub active at 0.
- Victory removes the strip with the dock; replay brings it back at Soap 0.

- [ ] **Step 6: Run the full gate**

Run: `pnpm test && pnpm test:e2e && pnpm check`

Expected: all unit/behavioral tests pass, all browser tests pass, `0 errors and 0 warnings`.

- [ ] **Step 7: Mark the spec implemented and commit**

Change the spec header to `**Status:** Implemented`.

```bash
git add tests/e2e/monster-wash.test.js docs/superpowers/specs/2026-12-09-wash-progress-bar-design.md
git commit -m "test(monster-wash): cover the progress strip end to end"
```
