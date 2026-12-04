# Hands-On Every Step Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make all five wash steps require rubbing the active tool on Grumble, with a visible change under the finger and a tool that follows the touch.

**Architecture:** A single distance-based rub engine replaces the four auto-play timers. The route accumulates work from pointer travel reported by the scene, an idle timeout is the only no-fail fallback, and the scene paints/erases masked canvas layers per step. Work only counts over the painted truck silhouette, sampled from a precomputed mask grid.

**Tech Stack:** SvelteKit 3, Svelte 5 runes, Canvas 2D, Web Audio, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-interactive-wash-design.md`

## Global Constraints

- No new runtime dependencies, no new painted art assets, no new locales.
- Static adapter output stays `build/`; `vercel.json` and PWA config stay unchanged.
- Five steps in fixed order: Suds → Scrub → Rinse → Dry → Shine.
- Work is distance-based, normalised by truck width; each step needs 5 truck-widths (Scrub 6); reduced motion 2.5 (Scrub 3).
- Idle fallback: 8 s after the last accepted rub (4 s reduced), not a wall-clock maximum.
- Work, particles and rub sounds only count where the truck mask is opaque; fall back to the rectangle when the mask is unavailable.
- Tab hide/show and bfcache restore keep both `work` and painted pixels; only timers and in-flight pointers are reset.
- Keep 64 px dock targets, portrait 390×844, 320 px 3+2 wrap, six locales, mute, reduced motion and offline PWA.
- Keep first-pointer lock and pointer capture; the tool follower is `pointer-events: none`.
- DPR is capped at 2; do not add per-move `getImageData` reads.
- E2E runs on `PLAYWRIGHT_PORT=4274` because port 4173 is occupied by another local app.

**Sequencing note:** Tasks 2 and 3 change the pure modules and support pieces before the route is rewired. The Svelte app is intentionally not runnable between Task 2 and Task 4. Gate Tasks 2–3 on their unit tests only; Task 4 restores the runnable app and the browser suite.

## Review Focus

- Rubbing the transparent margin or corner must add no work, no sound and no surface change.
- Continuous rubbing must never hit the idle fallback; only a real pause completes the step.
- Hide/show mid-rub must keep both work and the painted surface aligned.
- A tap, double tap or very short drag must not skip a step or leave a stale timer.
- Pointer leaving and re-entering the truck, and a resize mid-step, must leave the step completable without a stuck pointer.

---

### Task 1: Mask Sampling

**Files:**
- Create: `src/lib/monster-wash/mask.js`
- Test: `tests/unit/monster-wash-mask.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `maskGridFromAlpha(rgba, cols = 48, rows = 32, threshold = 128) -> { cols, rows, cells: Uint8Array, count: number }`
  - `isOnMask(grid, u, v) -> boolean` (`true` when `grid` is null or `grid.count === 0`)

- [ ] **Step 1: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { maskGridFromAlpha, isOnMask } from '../../src/lib/monster-wash/mask.js';

function grid2x2() {
  const rgba = new Uint8ClampedArray(2 * 2 * 4);
  rgba[3] = 255;   // (0,0) opaque
  rgba[15] = 255;  // (1,1) opaque
  return maskGridFromAlpha(rgba, 2, 2);
}

describe('mask sampling', () => {
  it('builds a grid from alpha and counts opaque cells', () => {
    const grid = grid2x2();
    expect(grid).toMatchObject({ cols: 2, rows: 2, count: 2 });
    expect(Array.from(grid.cells)).toEqual([1, 0, 0, 1]);
  });

  it('answers inside, outside and edge points', () => {
    const grid = grid2x2();
    expect(isOnMask(grid, 0.25, 0.25)).toBe(true);
    expect(isOnMask(grid, 0.75, 0.25)).toBe(false);
    expect(isOnMask(grid, 0.75, 0.75)).toBe(true);
    expect(isOnMask(grid, -0.01, 0.5)).toBe(false);
    expect(isOnMask(grid, 1, 0.5)).toBe(false);
  });

  it('falls back to the rectangle when there is no usable mask', () => {
    expect(isOnMask(null, 0.5, 0.5)).toBe(true);
    const empty = maskGridFromAlpha(new Uint8ClampedArray(16), 2, 2);
    expect(empty.count).toBe(0);
    expect(isOnMask(empty, 0.5, 0.5)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/unit/monster-wash-mask.test.js`

Expected: FAIL because `src/lib/monster-wash/mask.js` does not exist.

- [ ] **Step 3: Implement `src/lib/monster-wash/mask.js`**

Use a `Uint8Array(cols * rows)`; set `1` when `rgba[i * 4 + 3] >= threshold`. Validate `cols`, `rows` and `rgba.length >= cols * rows * 4`; return a zero grid on invalid input. `isOnMask` clamps nothing: reject `u < 0 || u >= 1 || v < 0 || v >= 1`, otherwise index `Math.floor(v * rows) * cols + Math.floor(u * cols)`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/unit/monster-wash-mask.test.js`

Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/monster-wash/mask.js tests/unit/monster-wash-mask.test.js
git commit -m "feat: add truck mask sampling"
```

---

### Task 2: Work State and Config

**Files:**
- Modify: `src/lib/monster-wash/config.js`
- Modify: `src/lib/monster-wash/washMachine.js`
- Test: `tests/unit/monster-wash-config.test.js`
- Test: `tests/unit/monster-wash-state.test.js`
- Test: `tests/behavioral/monster-wash.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `STEPS[i]` gains `mode`, `rub`, `idleMs`, `reducedRub`, `reducedIdleMs`; loses `washMs` and `reducedMs`.
  - `rubDistance(step, reduced = false)`, `idleTimeout(step, reduced = false)`
  - `RUB_HINT_MS`, `RUB_HINT_REDUCED_MS`
  - `addWork(state, amount) -> state`, `instructionKey(state) -> 'mwRub' | null`
  - `wash.work` in `createWash`, `tapTool`, `finishStep`, `resetWash`

- [ ] **Step 1: Rewrite the config test**

Replace the timing block with assertions for:

```js
expect(STEPS.map((s) => s.mode)).toEqual(['soap', 'scrub', 'rinse', 'dry', 'polish']);
expect(STEPS.map((s) => s.rub)).toEqual([5, 6, 5, 5, 5]);
expect(STEPS.map((s) => s.reducedRub)).toEqual([2.5, 3, 2.5, 2.5, 2.5]);
expect(STEPS.map((s) => s.idleMs)).toEqual([8000, 8000, 8000, 8000, 8000]);
expect(STEPS.map((s) => s.reducedIdleMs)).toEqual([4000, 4000, 4000, 4000, 4000]);
expect(rubDistance(STEPS[1], false)).toBe(6);
expect(rubDistance(STEPS[1], true)).toBe(3);
expect(idleTimeout(STEPS[0], false)).toBe(8000);
expect(idleTimeout(STEPS[0], true)).toBe(4000);
expect(HINT_MS).toBe(6000);
expect(RUB_HINT_MS).toBe(2000);
```

Remove imports of `SCRUB`, `stepDuration` and `SCRUB_HINT_MS`.

- [ ] **Step 2: Run the config test to verify it fails**

Run: `pnpm exec vitest run tests/unit/monster-wash-config.test.js`

Expected: FAIL on missing `mode`, `rub`, `rubDistance`, `RUB_HINT_MS`.

- [ ] **Step 3: Update `config.js`**

Use these step values:

| id | mode | rub | reducedRub | idleMs | reducedIdleMs | dirt | foam |
|---|---|---|---|---|---|---|---|
| suds | soap | 5 | 2.5 | 8000 | 4000 | 1 | 1 |
| scrub | scrub | 6 | 3 | 8000 | 4000 | 0.55 | 1 |
| rinse | rinse | 5 | 2.5 | 8000 | 4000 | 0 | 0 |
| dry | dry | 5 | 2.5 | 8000 | 4000 | 0 | 0 |
| shine | polish | 5 | 2.5 | 8000 | 4000 | 0 | 0 |

Keep `HINT_MS = 6000`, `HINT_REDUCED_MS = 1500`, `particleBudget` and `EYE_ANCHOR`. Add `RUB_HINT_MS = 2000`, `RUB_HINT_REDUCED_MS = 600`. Remove `SCRUB`, `stepDuration`, `washMs` and `reducedMs`.

- [ ] **Step 4: Run the config test to verify it passes**

Run: `pnpm exec vitest run tests/unit/monster-wash-config.test.js`

Expected: PASS.

- [ ] **Step 5: Rewrite the state test**

Cover:

```js
expect(createWash(7)).toMatchObject({ phase: 'idle', work: 0, index: 0 });
expect(tapTool(createWash(7), 'suds')).toMatchObject({ phase: 'working', work: 0 });
expect(addWork(createWash(7), 0.5)).toEqual(createWash(7)); // not working
const w = tapTool(createWash(7), 'suds');
expect(addWork(w, 0.4).work).toBe(0.4);
expect(addWork(addWork(w, 0.8), 0.8).work).toBe(1);
expect(addWork(w, -0.2)).toBe(w);
expect(addWork(w, Number.NaN)).toBe(w);
expect(instructionKey(w)).toBe('mwRub');
expect(instructionKey(createWash(7))).toBeNull();
const done = finishStep(addWork(w, 1));
expect(done).toMatchObject({ index: 1, work: 0 });
expect(resetWash({ ...w, work: 1 }, 9).work).toBe(0);
```

Update the full-playthrough loops to `w = finishStep(addWork(tapTool(w, step.id), 1))`.

- [ ] **Step 6: Run the state and behavioral tests to verify they fail**

Run: `pnpm exec vitest run tests/unit/monster-wash-state.test.js tests/behavioral/monster-wash.test.js`

Expected: FAIL on `working`, `work`, `addWork`, `instructionKey`.

- [ ] **Step 7: Update `washMachine.js`**

`tapTool` returns `{ ...state, phase: 'working', work: 0 }` for the active tool and keeps the nudge/ignore branches. `finishStep` accepts `working`, sets `work: 0` on the finished state and keeps the existing dirt/foam/victory values. `addWork` ignores any state that is not `working`, any non-finite or `<= 0` amount, and clamps at 1. `resetWash` sets `work: 0`. `instructionKey` returns `mwRub` only while working.

- [ ] **Step 8: Run the unit and behavioral tests to verify they pass**

Run: `pnpm exec vitest run tests/unit tests/behavioral`

Expected: PASS. The route still imports the old timing exports and expects the old phases, so `pnpm check`, the dev server and the browser suite will not compile until Task 4. Do not run them yet; execute Task 4 immediately after this commit.

- [ ] **Step 9: Commit**

```bash
git add src/lib/monster-wash/config.js src/lib/monster-wash/washMachine.js tests/unit/monster-wash-config.test.js tests/unit/monster-wash-state.test.js tests/behavioral/monster-wash.test.js
git commit -m "feat: make wash work distance-based"
```

---

### Task 3: Tool Props, Rub Sounds, Copy and Eye Moods

**Files:**
- Create: `src/lib/monster-wash/ToolProp.svelte`
- Modify: `src/lib/monster-wash/sound.js`
- Modify: `src/lib/monster-wash/Eye.svelte`
- Modify: `src/lib/stores/locale-extra.js`
- Test: `tests/unit/tool-prop.test.js`
- Test: `tests/unit/game-sound.test.js`
- Test: `tests/unit/monster-wash-locale.test.js`

**Interfaces:**
- Consumes: `STEPS[i].icon` names.
- Produces:
  - `<ToolProp name="suds|scrub|rinse|dry|shine" size={64} />`, root `[data-tool-prop="<name>"]`
  - `sound.rub(stepId)`, `sound.stepDone(stepId)`
  - `translations[locale].mwRub`
  - Eye class names `scrub` and `dry`

- [ ] **Step 1: Write the failing locale test**

```js
import { describe, it, expect } from 'vitest';
import { translations } from '../../src/lib/stores/locale.js';

describe('hands-on copy', () => {
  it('has the rub instruction in all six locales', () => {
    for (const code of ['en', 'it', 'ro', 'de', 'fr', 'zh']) {
      expect(translations[code].mwRub, code).toBeTruthy();
    }
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm exec vitest run tests/unit/monster-wash-locale.test.js`

Expected: FAIL because `mwRub` is missing.

- [ ] **Step 3: Add `mwRub` to every locale block in `locale-extra.js`**

Add after `mwShine` in each block:

```js
// en
mwRub: 'Rub the tool on Grumble',
// it
mwRub: "Strofina l'attrezzo su Grumble",
// ro
mwRub: 'Freacă unealta pe Grumble',
// de
mwRub: 'Reibe das Werkzeug über Grumble',
// fr
mwRub: "Frotte l'outil sur Grumble",
// zh
mwRub: '用工具在格朗布尔身上擦一擦',
```

- [ ] **Step 4: Run the locale test to verify it passes**

Run: `pnpm exec vitest run tests/unit/monster-wash-locale.test.js`

Expected: PASS.

- [ ] **Step 5: Write the failing ToolProp test**

```js
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ToolProp from '../../src/lib/monster-wash/ToolProp.svelte';

describe('tool props', () => {
  it('renders a chunky svg prop for each step', () => {
    for (const name of ['suds', 'scrub', 'rinse', 'dry', 'shine']) {
      const { container, unmount } = render(ToolProp, { props: { name } });
      expect(container.querySelector(`[data-tool-prop="${name}"]`)).toBeTruthy();
      expect(container.querySelector('svg')).toBeTruthy();
      unmount();
    }
  });
});
```

- [ ] **Step 6: Run it to verify it fails**

Run: `pnpm exec vitest run tests/unit/tool-prop.test.js`

Expected: FAIL because `ToolProp.svelte` does not exist.

- [ ] **Step 7: Implement `ToolProp.svelte`**

A 64×64 viewBox SVG inside a `<span class="prop" data-tool-prop={name}>`. Draw five props in the same chunky outline style as `ToolIcon.svelte`: a soapy sponge, a bristle brush, a hose nozzle, a dryer nozzle and a folded cloth. Use `currentColor` plus one accent per tool; add a soft drop shadow in CSS. The root span is `pointer-events: none` and `aria-hidden="true"`. Default `size = 64`.

- [ ] **Step 8: Run the ToolProp test to verify it passes**

Run: `pnpm exec vitest run tests/unit/tool-prop.test.js`

Expected: PASS (5 props).

- [ ] **Step 9: Write the failing sound test**

Add to `tests/unit/game-sound.test.js`:

```js
it('plays rub cues and completion cues', async () => {
  const ctx = stubAudioContext();
  const { createWashSound } = await import('../../src/lib/monster-wash/sound.js');
  const sound = createWashSound();
  sound.unlock();
  sound.rub('suds');
  expect(ctx.createBufferSource).toHaveBeenCalledTimes(1);
  sound.stepDone('rinse');
  expect(ctx.createBufferSource.mock.calls.length).toBeGreaterThan(1);
});
```

- [ ] **Step 10: Run it to verify it fails**

Run: `pnpm exec vitest run tests/unit/game-sound.test.js`

Expected: FAIL because `sound.rub` / `sound.stepDone` are missing.

- [ ] **Step 11: Add rub and completion cues to `sound.js`**

Replace the old `lastScrub` throttle state with `let lastRub = 0;`. Add short noise recipes `rubSuds`, `rubScrub`, `rubRinse`, `rubDry` (0.06–0.1 s, low volume) and a short triangle `rubShine`. Add a `scrubDone` recipe (soft noise + low tone) and a `chime` recipe (two short triangle tones, e.g. 660 then 880). Expose:

```js
rub(stepId) {
  const now = performance.now();
  if (now - lastRub < 90) return;
  lastRub = now;
  sound.play(`rub${stepId[0].toUpperCase()}${stepId.slice(1)}`);
}
stepDone(stepId) {
  sound.play(stepId === 'scrub' ? 'scrubDone' : stepId);
  sound.play('chime');
}
```

Keep `tap`, `nudge`, `victory`, `splat` and `dispose`. Remove the old `scrub()` method; Task 4 removes its only caller.

- [ ] **Step 12: Run the sound test to verify it passes**

Run: `pnpm exec vitest run tests/unit/game-sound.test.js`

Expected: PASS.

- [ ] **Step 13: Add the eye moods**

In `Eye.svelte`, add `class:scrub={mood === 'scrub'}` and `class:dry={mood === 'dry'}`; CSS `transform: scaleY(0.72)` for `scrub` and `transform: scale(1.04)` for `dry`, after the existing `rinse`/`happy` rules. No test; the scene sets the mood in Task 4/5.

- [ ] **Step 14: Commit**

```bash
git add src/lib/monster-wash/ToolProp.svelte src/lib/monster-wash/sound.js src/lib/monster-wash/Eye.svelte src/lib/stores/locale-extra.js tests/unit/tool-prop.test.js tests/unit/game-sound.test.js tests/unit/monster-wash-locale.test.js
git commit -m "feat: add tool props, rub cues and copy"
```

---

### Task 4: Hands-On Loop for All Five Steps

**Files:**
- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/monster-wash/WashScene.svelte`
- Test: `tests/e2e/monster-wash.test.js`
- Test: `tests/behavioral/monster-wash.test.js` (if the route needs a behavioral hook)

**Interfaces:**
- Consumes: `STEPS`, `rubDistance`, `idleTimeout`, `HINT_MS`, `RUB_HINT_MS`, `addWork`, `instructionKey`, `maskGridFromAlpha`, `isOnMask`, `ToolProp`, `sound.rub`, `sound.stepDone`.
- Produces:
  - `WashScene` props: `onRubStart()`, `onRub(travel)`, `onRubEnd()`, `finishNonce`, `finishedId`
  - Root test hooks: `data-phase="working"`, `data-work="0.00"`, `[data-rub-surface]`, `[data-tool-prop]`, `[data-hint="rub"]`

- [ ] **Step 1: Rewrite the route timers**

Remove `washTimer`, `capTimer`, `contactTimer`, `scheduleWash`, `finishScrub` and `armScrub`. Add:

```js
let finishedId = $state(null);
let finishNonce = $state(0);
let idleTimer = null;

function clearIdle() { if (idleTimer) clearTimeout(idleTimer); idleTimer = null; }

function armIdle() {
  clearIdle();
  if (paused || wash.phase !== 'working') return;
  const step = STEPS[wash.index];
  idleTimer = setTimeout(() => { idleTimer = null; finishCurrent(); }, idleTimeout(step, reduced));
}

function finishCurrent() {
  if (wash.phase !== 'working') return;
  const step = STEPS[wash.index];
  clearIdle();
  finishedId = step.id;
  finishNonce += 1;
  wash = finishStep(wash);
  showHint = false;
  sound.stepDone(step.id);
  touch();
}

function onRub(travel) {
  if (wash.phase !== 'working' || !(travel > 0)) return;
  wash = addWork(wash, travel);
  sound.rub(STEPS[wash.index]?.id);
  touch();
  if (wash.work >= 1) finishCurrent();
}
```

`touch()` keeps `lastInput += 1; showHint = false;` and now calls `armIdle()`. `tap` sets the state, increments `effectNonce`, plays `sound.tap()`, and calls `touch()`; nothing else arms a timer. `playAgain` clears idle, resets, increments `effectNonce`/`resetNonce`, calls `touch()`. `pausePlay` sets `paused = true`, clears idle, hides the hint. `resumePlay` sets `paused = false`; if working, increments `restoreNonce` and calls `touch()`. `onDestroy` clears idle before disposing sound.

- [ ] **Step 2: Replace the hint effect**

Keep the existing `$effect` shape but use two waits:

```js
const wait = wash.phase === 'working'
  ? (reduced ? RUB_HINT_REDUCED_MS : RUB_HINT_MS)
  : (reduced ? HINT_REDUCED_MS : HINT_MS);
```

No idle timer in this effect; `armIdle` owns it. Clear the hint timer on cleanup.

- [ ] **Step 3: Update the route markup and live text**

Pass `{finishNonce}`, `finishedId={finishedId}`, `onRubStart`, `onRub`, `onRubEnd` to `WashScene`; remove the old scrub callbacks. Add `data-work={wash.work.toFixed(2)}` to `.monster-wash`. Build `liveText` from `statusKey(wash)` plus `instructionKey(wash)` when present.

- [ ] **Step 4: Add the mask grid and tool state to `WashScene`**

New state: `detailCanvas` later (Task 5), `maskGrid = null`, `toolX = 62`, `toolY = 62`, `toolTilt = 0`, `lastBurstAt = 0`, `toolVisible = $derived(wash.phase === 'working')`, `activeStep = $derived(STEPS[wash.index])`. After the images decode in `onMount`, build the grid:

```js
const cols = 48, rows = 32;
const off = document.createElement('canvas');
off.width = cols; off.height = rows;
const octx = off.getContext('2d', { willReadFrequently: true });
octx.drawImage(maskImg, 0, 0, cols, rows);
maskGrid = maskGridFromAlpha(octx.getImageData(0, 0, cols, rows).data, cols, rows);
```

If `getImageData` or the mask fails, leave `maskGrid = null` (rectangle fallback).

- [ ] **Step 5: Replace the pointer handlers**

`pointFrom(event)` returns `{ x, y, u, v, width, height }` relative to `truckStack`; `updateTool(event)` sets `toolX/toolY` as percentages of the scene and `toolTilt` from the horizontal delta. `down` only starts when `wash.phase === 'working'`; capture the pointer; set `lastPoint`; update the tool; if `isOnMask(maskGrid, point.u, point.v)`, call `onRubStart()` and `paintAt(point)`. `move` updates the tool first; if the pointer is active and the current and previous points are both on the mask, accumulate `travel = Math.hypot(dx, dy) / point.width`; paint the path points that are on the mask; call `onRub(travel)` when `travel > 0`. If the pointer enters the mask, call `onRubStart()` once. `up` clears the pointer, calls `onRubEnd()`, releases capture.

- [ ] **Step 6: Add the surface primitives and generic modes**

Implement:

```js
function eraseDirtAt(point) { /* destination-out radial on dirtCanvas */ }
function eraseFoamAt(point) { /* destination-out radial on foamCanvas */ }
function paintFoamAt(point) { /* source-over soft blobs on foamCanvas, then destination-in mask */ }
function burstAt(kind, point) { /* 80 ms throttle, field?.burst(kind, { x: point.u, y: point.v, count: 1 }) */ }
```

`paintAt(point)` switches on `activeStep.mode`: `soap` → `paintFoamAt` + foam burst; `scrub` → erase dirt + foam + mud burst; `rinse` → erase foam + water burst; `dry` → erase foam + dry burst (detail layer in Task 5); `polish` → erase foam + sparkle burst (detail/gloss in Task 5). Reuse `brushRadius`. Rename the scene's `scrubbing` class and cursor rule to `working` so the drag surface stays styled.

- [ ] **Step 7: Replace `runEffect` with begin/complete**

`beginStep(step)` clears timers, resets `shine`, `shower`, `shiver`, and places the tool at 62/62 (lower-right). Per mode: `soap` clears the foam canvas, sets `foamOpacity = 1`, `dirtFade = 1`; `scrub` sets `foamOpacity = 1`, `dirtFade = 1`; `rinse` sets `foamOpacity = 1` and leaves `dirtFade` at its scrub value (0.7); `dry`/`polish` leave both. Set `eyeMood` (`rinse`, `scrub`, otherwise `idle`). `completeStep(id)` applies: suds → full `drawFoam()`, foam burst; scrub → `dirtFade = 0.7`; rinse → `foamOpacity = 0`, `dirtFade = 0`; dry → nothing yet; shine → `shine = true` + sparkle burst. Drive `beginStep` from `effectNonce` and `completeStep` from `finishNonce` + `finishedId`; guard with `lastNonce`/`lastFinish`. Add `transition: opacity 0.4s ease` to `.dirt` so the scrub-to-rinse fade reads.

- [ ] **Step 8: Render the tool follower**

Inside `.scene`, after the truck stack, render:

```svelte
{#if toolVisible && activeStep}
  <span
    class="tool-follow"
    data-tool-follow
    style:left="{toolX}%"
    style:top="{toolY}%"
    style:--tilt="{toolTilt}deg"
  >
    <ToolProp name={activeStep.icon} size={64} />
  </span>
{/if}
```

CSS: absolute, `transform: translate(-50%, -115%) rotate(var(--tilt, 0deg))`, `pointer-events: none`, `z-index: 3`, transition on left/top 80 ms; no tilt under reduced motion. The rub hint block checks `wash.phase === 'working'`; rename its `data-hint` to `rub`.

- [ ] **Step 9: Add the e2e helper and core tests**

Use `PLAYWRIGHT_PORT=4274`.

```js
async function rubTruck(page, passes = 7) {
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
```

Update every test that expected auto-advance. The full wash taps a tool, expects `data-phase="working"`, rubs, and waits for the next `data-step`. Add:

- `plays the five-step wash and replays`: tap, rub and advance through all five steps, replay, and verify `data-washes`.
- `a tap alone does not advance`: tap Suds, wait 600 ms, expect step Suds + phase working; rub, expect Scrub.
- `the tool follows the step`: after tapping Suds, `[data-tool-prop="suds"]` visible; after advancing to Scrub and tapping it, `[data-tool-prop="scrub"]` visible.
- `the idle timeout completes a step`: reduced motion, tap Suds, expect Scrub with `timeout: 6000` without touching.
- `shows a rub hint after idling`: tap Suds, expect `[data-hint="rub"]` within 2 s (600 ms reduced).
- `rapid double tap does not skip`: double-click Suds, expect step Suds phase working after 600 ms; rub to finish.
- Keep `64px tools`, `loads the painted stage` (rename the selector to `[data-rub-surface]`), `truck 404` (tap + rub), `replays twice`, and the PWA offline test updated to the new interaction.

- [ ] **Step 10: Add the no-fail and resume e2e tests**

- `rubbing the empty corner does nothing`: tap Suds, drag inside the top-left 8% of the truck box 7 passes, expect step Suds and `data-work="0.00"`; then rub the body, expect Scrub.
- `continuous rubbing outlasts the idle timeout`: reduced motion, tap Suds, wiggle 2 px every 400 ms for 5 s without crossing the 2.5-width threshold, expect step Suds; then rub out, expect Scrub.
- `hide/show keeps work and suds`: tap Suds, rub 2 passes, read `data-work`; hide 500 ms, show; expect phase working, step Suds, `data-work` at least the previous value; finish the rub.
- `pageshow keeps work`: same via `pageshow` with `persisted`.
- `leaving and re-entering the truck keeps going`: tap Suds, start on the body, drag off the mask and back, then rub out; expect Scrub and no stuck pointer.
- `restores a rub in progress`: tap Suds, rub out, tap Scrub, rub a little, hide/show; expect phase working, step Scrub, work retained and foam opacity > 0.5.

- [ ] **Step 11: Run the e2e suite**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e`

Expected: all app tests pass, including the updated full wash. If a test is timing-sensitive, wait on `data-step`/`data-work`, never on fixed long sleeps except the intentional idle test.

- [ ] **Step 12: Run the unit suite and commit**

Run: `pnpm test && pnpm check`

Expected: PASS.

```bash
git add src/routes/+page.svelte src/lib/monster-wash/WashScene.svelte tests/e2e/monster-wash.test.js
git commit -m "feat: make every wash step hands-on"
```

---

### Task 5: Per-Step Surface Detail

**Files:**
- Modify: `src/lib/monster-wash/WashScene.svelte`
- Modify: `src/lib/monster-wash/dirt.js` (only if a droplet helper is added)
- Test: `tests/e2e/monster-wash.test.js`
- Test: `tests/unit/monster-wash-dirt.test.js` (only if a helper is added)

**Interfaces:**
- Consumes: `makeSplats`, `maskImg`, `brushRadius`.
- Produces:
  - `canvas.detail` inside the truck stack
  - `glossOpacity` derived from `wash.shine`, active `polish` mode and `wash.work`
  - Droplet/sparkle painting and erasing, rinse sheet, eye moods

- [ ] **Step 1: Add the detail canvas**

Add `detailCanvas` state next to the dirt/foam canvases, sized and masked like them in `resizeLayers`. Add `clearDetail()`, `drawDroplets()` (40 small ellipses from `makeSplats(wash.seed + 7, 40)`, masked), `eraseDetailAt(point)` and `paintSparkleAt(point)` (a four-point star, masked). Clear the detail canvas in the reset effect and at the start of every `beginStep` except `dry`; redraw droplets on resize when the active mode is `dry`; clear it when the active mode is `polish`. Do not read pixels per move.

- [ ] **Step 2: Wire Dry and Shine**

`beginStep` for `dry` calls `drawDroplets()`, sets `eyeMood='dry'`, sets `shiver=true` and clears it after 700 ms. `beginStep` for `polish` clears the detail canvas and sets `eyeMood='idle'`. `paintAt` for `dry` calls `eraseDetailAt` + dry burst; for `polish` calls `paintSparkleAt` + sparkle burst. `completeStep` for `dry` clears the detail canvas and `shiver`; for `polish` sets `shine=true`, clears the detail canvas, bursts sparkles and sets `eyeMood='happy'`. Rinse completion shows the water sheet for 600 ms.

- [ ] **Step 3: Drive the gloss with work**

Replace the `.gloss` class-only toggle with:

```js
const glossOpacity = $derived(
  wash.shine ? 1
    : wash.phase === 'working' && activeStep?.mode === 'polish' ? wash.work
      : 0
);
```

Bind `style:opacity={glossOpacity}` on `.gloss`; keep the headlights tied to `shine`.

- [ ] **Step 4: Add the surface e2e checks**

Add a helper:

```js
async function alphaSum(page, selector) {
  return page.locator(selector).evaluate((canvas) => {
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (let i = 3; i < data.length; i += 4) sum += data[i];
    return sum;
  });
}
```

Add a `playStep(page, tool)` helper that taps the tool, expects `working`, rubs out the step and waits for the next tool. Add tests:

- `Suds paints foam under the finger`: after tapping Suds, `alphaSum('.foam')` is 0; after 2 body passes it is > 0.
- `Scrub removes dirt`: play Suds, tap Scrub, record `alphaSum('.dirt')`, rub 2 passes; the sum is lower.
- `Dry clears droplets`: play through Rinse, tap Dry, `alphaSum('.detail')` > 0; after 2 passes it is lower.
- `Shine raises the gloss`: play through Dry, tap Shine, after 2 passes `Number(getComputedStyle(gloss).opacity)` > 0; at victory it is 1.

- [ ] **Step 5: Add the resize e2e and run the suite**

- `a resize mid-step stays completable`: start Suds, resize to 768×1024, finish the rub, expect Scrub.

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e`

Expected: all tests pass, including the new surface checks.

- [ ] **Step 6: Commit**

```bash
git add src/lib/monster-wash/WashScene.svelte src/lib/monster-wash/dirt.js tests/e2e/monster-wash.test.js tests/unit/monster-wash-dirt.test.js
git commit -m "feat: add per-step wash surfaces"
```

---

### Task 6: Docs, Verification and Release

**Files:**
- Modify: `README.md`
- Modify: `docs/design.md` (superseded note)
- Test: full suite
- Release: `main` → GitHub → Vercel

**Interfaces:**
- Consumes: everything above.
- Produces: a public, deployed build.

- [ ] **Step 1: Update the README**

Replace "One hands-on moment" with a line that every step is hands-on: soap, brush, hose, dryer and cloth each follow the finger. Add `mask.js` and `ToolProp.svelte` to the project map. Keep the existing live link, art note and test commands.

- [ ] **Step 2: Mark the old design as superseded**

At the top of `docs/design.md`, add a one-line note: the one-scrub interaction is superseded by `docs/superpowers/specs/2026-12-04-interactive-wash-design.md`; the art, five steps and no-fail rules still apply.

- [ ] **Step 3: Run every gate**

```bash
pnpm test
pnpm check
pnpm build
PLAYWRIGHT_PORT=4274 pnpm test:e2e
```

Expected: all unit/behavioral tests pass, 0 type errors, the static build writes `build/`, and every app + PWA test passes.

- [ ] **Step 4: Commit the docs and plan**

```bash
git add README.md docs/design.md docs/superpowers/plans/2026-12-04-interactive-wash.md
git commit -m "docs: describe the hands-on wash"
```

- [ ] **Step 5: Push and verify auto-deploy**

```bash
git push origin main
vercel ls monster-wash --environment production
```

Expected: a new READY production deployment whose Git commit is the new `main`. Vercel is connected to `ionutale/monster-wash`, so no manual deploy is needed.

- [ ] **Step 6: Smoke the live site**

Run a Playwright script against `https://monster-wash.vercel.app`: tap Suds, rub the truck body, expect `data-step="scrub"`; assert no console errors; confirm `/sw.js` and the art return 200.

- [ ] **Step 7: Report**

Give the live URL, the commit, the test counts, and any tuning values actually shipped (rub distance and idle timeout).
