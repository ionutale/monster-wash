# Monster Drive Signature Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the data-driven signature-action system and give all 21 vehicles their own action, starting with the seven rig-heavy vehicles.

**Architecture:** Each vehicle carries an `action` record in the existing registry. A pure `actions.js` module validates the record and interpolates the rest/active pose. `DriveScene.svelte` renders the action button and the cutout part plus its socket layer, driven by the existing frame loop. Each action has a unique procedural cue in `actionSounds.js`. A small Python/Pillow script cuts the part and paints the socket from the existing side art.

**Tech Stack:** SvelteKit 3, Svelte 5, Planck.js, Vitest, Playwright, Python/Pillow for asset rigging.

**Spec:** `docs/superpowers/specs/2026-12-08-drive-signature-actions-design.md`

## Global Constraints

- Ages 2–5, portrait 390×844, usable at 320 px, no reading required.
- Light world effects only: particles, glow, small screen nudge and audio. No speed, grip, collision or finish changes.
- One rAF loop. Keep the existing 70-particle cap.
- Every cue respects the existing SFX slider and mute.
- Reduced motion snaps the part and skips particles/nudge.
- The action button is in the same place for every vehicle; no dead buttons.
- All 21 vehicles are the target; batch 1 is the seven rig-heavy vehicles.

## Review Focus

- **Ghost part:** the socket must cover the rest-pose part completely; otherwise the active pose shows a duplicate. Every rig task ends with a rest/active screenshot check, and the e2e asserts the socket image loads.
- **Part carries wheel pixels:** the cutout must subtract the wheel discs or a chunk of wheel travels with the part. The rig script subtracts them; the screenshot check must include a wheel.
- **Wrong pivot:** a part that swings from the wrong point is obvious. Every rig screenshot is inspected at rest and active.
- **Button at 320 px:** the action button must not overlap the speedometer or leave the viewport. The e2e checks bounding boxes at 320×568.
- **Hint repeats:** the one-time pulse must not fire on every drive. The e2e clears storage, checks the pulse, reloads, and expects no pulse.

---

## File Structure

**New**
- `src/lib/drive/actions.js` — action kinds, validation, pose interpolation.
- `src/lib/monster-wash/actionSounds.js` — per-action procedural recipes.
- `scripts/rig_action.py` — cutout/socket/icon generator.
- `static/art/drive/actions/<id>-part.webp` — moving layer.
- `static/art/drive/actions/<id>-socket.webp` — cavity/frame layer.
- `static/art/drive/actions/<id>-icon.webp` — 128×128 button icon.
- `tests/unit/drive-actions.test.js`
- `tests/unit/action-sounds.test.js`
- `tests/e2e/drive-actions.test.js`

**Modified**
- `src/lib/monster-wash/config.js` — `action` on every vehicle.
- `src/lib/drive/DriveScene.svelte` — button, layers, state, effects, cue.
- `src/routes/+page.svelte` — route `action:` cues.
- `src/lib/monster-wash/sound.js` — spread action recipes, add `action(key)`.
- `tests/unit/monster-wash-config.test.js` — action validation.
- `README.md`, spec, `static/art/monster-wash/PROVENANCE.md`.

---

## Task 1: Action model

**Files:**
- Create: `src/lib/drive/actions.js`
- Create: `tests/unit/drive-actions.test.js`

**Interfaces:**
- Produces:
  - `ACTION_KINDS: readonly string[]`
  - `validateAction(action: object): string[]` — empty means valid.
  - `easeInOut(t: number): number`
  - `poseAt(action: object, progress: number): { dx: number, dy: number, angle: number }`
  - `isSpin(action: object): boolean`

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/drive-actions.test.js
import { describe, it, expect } from 'vitest';
import {
  ACTION_KINDS, validateAction, easeInOut, poseAt, isSpin
} from '../../src/lib/drive/actions.js';

const base = {
  id: 'forks',
  kind: 'raise',
  label: 'Raise the forks',
  part: '/art/drive/actions/lift-part.webp',
  socket: '/art/drive/actions/lift-socket.webp',
  icon: '/art/drive/actions/lift-icon.webp',
  pivot: { x: 0.5, y: 0.5 },
  rest: { dx: 0, dy: 0, angle: 0 },
  active: { dx: 0, dy: -0.2, angle: 0 },
  duration: 700,
  sound: 'actionLift',
  effect: null
};

describe('action model', () => {
  it('lists the ten primitives', () => {
    expect(ACTION_KINDS).toEqual([
      'raise', 'tip', 'spin', 'swing', 'open',
      'lights', 'spray', 'puff', 'bounce', 'tilt'
    ]);
  });

  it('accepts a valid rigged action', () => {
    expect(validateAction(base)).toEqual([]);
  });

  it('rejects a rig without a part, socket or icon', () => {
    expect(validateAction({ ...base, part: null })).toContain('part');
    expect(validateAction({ ...base, socket: null })).toContain('socket');
    expect(validateAction({ ...base, icon: null })).toContain('icon');
  });

  it('rejects a pivot outside 0..1 and a bad duration', () => {
    expect(validateAction({ ...base, pivot: { x: 1.2, y: 0.5 } })).toContain('pivot');
    expect(validateAction({ ...base, duration: 10 })).toContain('duration');
  });

  it('allows an effect-only action without a part or socket', () => {
    const lights = {
      ...base, kind: 'lights', part: null, socket: null,
      effect: { kind: 'lights', anchors: [{ x: 0.5, y: 0.4 }] }
    };
    expect(validateAction(lights)).toEqual([]);
  });

  it('eases from rest to active and back', () => {
    expect(poseAt(base, 0)).toEqual({ dx: 0, dy: 0, angle: 0 });
    expect(poseAt(base, 1)).toEqual({ dx: 0, dy: -0.2, angle: 0 });
    expect(poseAt(base, 0.5).dy).toBeCloseTo(-0.1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it('knows a spin', () => {
    expect(isSpin({ ...base, kind: 'spin' })).toBe(true);
    expect(isSpin(base)).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm test tests/unit/drive-actions.test.js`
Expected: FAIL — cannot resolve `../../src/lib/drive/actions.js`.

- [ ] **Step 3: Implement `src/lib/drive/actions.js`**

Export the ten kinds, `easeInOut` (`t*t*(3-2*t)` clamped 0..1), `isSpin`, `poseAt` (ease the progress, lerp `dx`, `dy`, `angle`), and `validateAction`. Validation rules:

- `id`, `label`, `sound` non-empty strings.
- `kind` in `ACTION_KINDS`.
- `pivot.x`/`pivot.y` finite and 0..1.
- `rest` and `active` have finite `dx`, `dy`, `angle`.
- `duration` 200..1500 for non-spin; spin may use the same range.
- `icon` required for every action, including effect-only ones.
- `part` and `socket` required for `raise`, `tip`, `swing`, `open`, `tilt`, `spin`; optional for `lights`, `spray`, `puff`, `bounce`.
- `effect` required for `lights`, `spray`, `puff`; optional elsewhere.
- Return error strings naming the field (`'part'`, `'pivot'`, `'duration'`, `'kind'`, `'sound'`, `'effect'`).

- [ ] **Step 4: Run the test and confirm it passes**

Run: `pnpm test tests/unit/drive-actions.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/actions.js tests/unit/drive-actions.test.js
git commit -m "feat: add the signature action model"
```

---

## Task 2: Lift config and validation

**Files:**
- Modify: `src/lib/monster-wash/config.js`
- Modify: `tests/unit/monster-wash-config.test.js`

**Interfaces:**
- Consumes: `validateAction` from Task 1.
- Produces: `vehicleById('lift').action` with the exact shape below; later tasks read `action.part`, `action.socket`, `action.icon`, `action.pivot`, `action.rest`, `action.active`, `action.duration`, `action.sound`, `action.effect`, `action.label`.

- [ ] **Step 1: Write the failing config test**

Add to `tests/unit/monster-wash-config.test.js`:

```js
import { validateAction } from '../../src/lib/drive/actions.js';

it('validates every configured signature action', () => {
  for (const vehicle of VEHICLES) {
    if (!vehicle.action) continue;
    expect(validateAction(vehicle.action), vehicle.id).toEqual([]);
  }
});

it('gives Lift a fork action', () => {
  const lift = vehicleById('lift');
  expect(lift.action.kind).toBe('raise');
  expect(lift.action.label).toBe('Raise the forks');
  expect(lift.action.sound).toBe('actionLift');
  expect(lift.action.part).toMatch(/lift-part\.webp$/);
  expect(lift.action.socket).toMatch(/lift-socket\.webp$/);
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm test tests/unit/monster-wash-config.test.js`
Expected: FAIL — `lift.action` is undefined.

- [ ] **Step 3: Add the action to Lift**

In `config.js`, on the `lift` entry, add:

```js
action: Object.freeze({
  id: 'forks',
  kind: 'raise',
  label: 'Raise the forks',
  part: '/art/drive/actions/lift-part.webp',
  socket: '/art/drive/actions/lift-socket.webp',
  icon: '/art/drive/actions/lift-icon.webp',
  pivot: { x: 0.81, y: 0.56 },
  rest: { dx: 0, dy: 0, angle: 0 },
  active: { dx: 0, dy: -0.18, angle: 0 },
  duration: 700,
  sound: 'actionLift',
  effect: null
})
```

The pivot and active pose are starting values; Task 4 calibrates them against the actual cutout.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `pnpm test tests/unit/monster-wash-config.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/monster-wash/config.js tests/unit/monster-wash-config.test.js
git commit -m "feat: give Lift a signature fork action"
```

---

## Task 3: Action button, toggle and first-drive hint

**Files:**
- Modify: `src/lib/drive/DriveScene.svelte`
- Create: `tests/e2e/drive-actions.test.js`

**Interfaces:**
- Consumes: `vehicle.action.label` and `vehicle.action.icon` from Task 2.
- Produces:
  - Button element: `data-vehicle-action`, `data-vehicle-action-active="true|false"`, `data-vehicle-action-hint="true|false"`, `aria-label={action.label}`.
  - Local storage key: `mw:action-hint` (JSON array of vehicle ids).
  - `toggleAction()` state used by Task 4 for the part renderer and Task 5 for the cue.

- [ ] **Step 1: Write the failing e2e tests**

```js
// tests/e2e/drive-actions.test.js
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

test('a vehicle without an action has no button', async ({ page }) => {
  await startDrive(page, 'grumble');
  await expect(page.locator('[data-vehicle-action]')).toHaveCount(0);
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
  await page.waitForTimeout(700);
  const before = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  await page.locator('[data-vehicle-action]').click();
  await page.waitForTimeout(300);
  const after = Number(await page.locator('[data-drive]').getAttribute('data-drive-x'));
  await page.locator('[data-pedal="go"]').dispatchEvent('pointerup');
  expect(after).toBeGreaterThan(before);
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js`
Expected: FAIL — no `[data-vehicle-action]`.

- [ ] **Step 3: Implement the button and state in `DriveScene.svelte`**

- Add `let actionActive = false; let actionHint = false; let actionHintTimer;`.
- Add `const ACTION_HINT_KEY = 'mw:action-hint';`.
- Helpers `hasAction()`, `readSeenActions()`, `markActionSeen(id)`, `startActionHint()`. Use `try/catch` around `localStorage`; fall back to a per-session pulse.
- `toggleAction()`: return if `finished` or `!vehicle.action`; flip `actionActive`; call `onCue(\`action:${vehicle.action.sound}\`)`.
- On mount, if `hasAction()`, `startActionHint()`. Clear the timer on destroy.
- Markup inside `{#if !finished && vehicle.action}`:

```svelte
<button
  type="button"
  class="vehicle-action"
  class:hint={actionHint && !reduced}
  data-vehicle-action
  data-vehicle-action-active={actionActive ? 'true' : 'false'}
  data-vehicle-action-hint={actionHint ? 'true' : 'false'}
  aria-label={vehicle.action.label}
  onclick={toggleAction}
>
  <img src={vehicle.action.icon} alt="" draggable="false" />
</button>
```

- CSS: `position:absolute; right:14px; bottom:calc(112px + env(safe-area-inset-bottom)); width:68px; height:68px; border-radius:50%; z-index:9;` matching the pedal palette. The icon is 42px. Add a gentle `action-pulse` keyframe; `@media (prefers-reduced-motion: reduce)` sets `animation:none`.
- Hide on finish via the `{#if !finished}` guard. Reset `actionActive` and the timer when the vehicle changes or the run restarts.
- Note: the garage button already uses `data-action="garage"`; do not reuse `data-action` for the new button.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/DriveScene.svelte tests/e2e/drive-actions.test.js
git commit -m "feat: add the signature action button and first-drive hint"
```

---

## Task 4: Cutout renderer and the Lift rig

**Files:**
- Create: `scripts/rig_action.py`
- Create: `static/art/drive/actions/lift-part.webp`
- Create: `static/art/drive/actions/lift-socket.webp`
- Create: `static/art/drive/actions/lift-icon.webp`
- Modify: `src/lib/drive/DriveScene.svelte`
- Modify: `tests/e2e/drive-actions.test.js`
- Modify: `src/lib/monster-wash/config.js` (calibrated pivot/active)

**Interfaces:**
- Consumes: `vehicle.action.part`, `.socket`, `.pivot`, `.rest`, `.active`, `.duration`; `poseAt` from Task 1.
- Produces:
  - `[data-action-socket]` and `[data-action-part]` images inside `.vehicle-layer`.
  - A part transform in `style.transform` using `translate(<px>px, <px>px) rotate(<deg>deg)`.
  - `scripts/rig_action.py <id>` reads `RIGS[id]` and writes the three assets.

- [ ] **Step 1: Extend the e2e test**

Add to `tests/e2e/drive-actions.test.js`:

```js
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js`
Expected: FAIL — no `[data-action-part]` and the asset 404s.

- [ ] **Step 3: Write `scripts/rig_action.py`**

The script reads a `RIGS` dict with one entry per vehicle:

```python
RIGS = {
  'lift': {
    'source': 'static/art/drive/lift-side.webp',
    'polygon': [(x, y), ...],       # normalized, traced around the carriage + forks
    'pivot': (0.81, 0.56),          # normalized, carriage centre on the mast
    'active': {'dx': 0.0, 'dy': -0.18, 'angle': 0.0},
    'icon_box': (0.80, 0.52, 0.99, 0.72),  # normalized crop
    'wheels': [(0.213, 0.778, 0.258), (0.684, 0.779, 0.258)],
    'socket': '#2b3440',
  },
}
```

Pipeline per vehicle:

1. Open the 1200×800 side art as RGBA.
2. Build the part mask from `polygon`; subtract every wheel disc (`cx,cy,r = wheel size * 1200 / 2`); feather 1.5 px.
3. Save `part`: the source pixels with the mask alpha.
4. Build the socket mask from the same polygon minus wheels; dilate 2 px so it fully covers the rest part; fill with a vertical graphite gradient plus a 3 px lighter outline; save `socket`.
5. Crop the part to `icon_box`, fit into 108×108, centre on a 128×128 transparent canvas; save `icon`.
6. Print the pivot and active pose for the config.

The Lift part is the fork carriage on the mast plus the two forks. Do not include the mast itself. The current side art faces right; the forks are the two yellow bars at the right edge, the carriage is the blue block at the mast. The front wheel is below the forks; subtract its disc.

- [ ] **Step 4: Run the rig and inspect the assets**

Run:

```bash
python3 scripts/rig_action.py lift
python3 - <<'PY'
from PIL import Image
for name in ('lift-part', 'lift-socket', 'lift-icon'):
    im = Image.open(f'static/art/drive/actions/{name}.webp')
    print(name, im.size, im.mode, im.getbbox())
PY
```

Expected: part/socket 1200×800 RGBA with a non-empty bbox; icon 128×128 RGBA. Create a contact sheet of the base art, part, socket and icon; open it and confirm the part is only the carriage/forks, the wheel is excluded, and the socket covers the part footprint.

- [ ] **Step 5: Render the part and socket in `DriveScene.svelte`**

Add inside `.vehicle-layer`, after the wheels:

```svelte
{#if vehicle.action?.part}
  <img class="action-socket" src={vehicle.action.socket} alt="" aria-hidden="true" data-action-socket />
  <img
    class="action-part"
    bind:this={partEl}
    src={vehicle.action.part}
    alt=""
    aria-hidden="true"
    data-action-part
  />
{/if}
```

CSS: both are `position:absolute; inset:0; width:100%; height:100%; pointer-events:none; object-fit:contain;`. Socket z-index 1, part z-index 3. The part has `transform-origin` set from `action.pivot` and a `will-change: transform`.

Import `poseAt` from `./actions.js`. In the frame loop, track `actionProgress`
(0..1) with `dt` and `action.duration`; on toggle, reverse from the current
progress. Compute `const pose = poseAt(vehicle.action, actionProgress);` and set:

```js
partEl.style.transformOrigin = `${action.pivot.x * 100}% ${action.pivot.y * 100}%`;
partEl.style.transform = `translate(${pose.dx * artWidth}px, ${pose.dy * artWidth}px) rotate(${pose.angle}deg)`;
```

For `kind: 'spin'`, accumulate a continuous angle while active and damp it to a stop when inactive; do not use the 0..1 pose for the angle.

- [ ] **Step 6: Run the e2e and confirm it passes**

Run: `PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js`
Expected: PASS.

- [ ] **Step 7: Screenshot rest and active**

Take two Playwright screenshots at 390×844: Lift at rest and after one tap. Confirm the forks rise, the socket shows the mast channel, no ghost fork remains below, and the front wheel is intact. Adjust the polygon/pivot/active in `scripts/rig_action.py` and the config until clean.

- [ ] **Step 8: Commit**

```bash
git add scripts/rig_action.py static/art/drive/actions/lift-*.webp \
  src/lib/drive/DriveScene.svelte tests/e2e/drive-actions.test.js \
  src/lib/monster-wash/config.js
git commit -m "feat: render the Lift fork cutout and socket"
```

---

## Task 5: Action sounds and the Lift cue

**Files:**
- Create: `src/lib/monster-wash/actionSounds.js`
- Modify: `src/lib/monster-wash/sound.js`
- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/drive/DriveScene.svelte` (the toggle already emits the cue)
- Create: `tests/unit/action-sounds.test.js`

**Interfaces:**
- Consumes: `vehicle.action.sound`; `onCue` prop.
- Produces: `ACTION_SOUNDS` recipe map; `sound.action(key)`; `driveCue` handles `action:<key>`.

- [ ] **Step 1: Write the failing test**

```js
// tests/unit/action-sounds.test.js
import { describe, it, expect } from 'vitest';
import { ACTION_SOUNDS } from '../../src/lib/monster-wash/actionSounds.js';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';

describe('action sounds', () => {
  it('has a function for every configured action sound', () => {
    for (const vehicle of VEHICLES) {
      if (!vehicle.action) continue;
      expect(typeof ACTION_SOUNDS[vehicle.action.sound], vehicle.id).toBe('function');
    }
  });

  it('uses unique recipe keys', () => {
    const keys = Object.keys(ACTION_SOUNDS);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm test tests/unit/action-sounds.test.js`
Expected: FAIL — cannot resolve `actionSounds.js`.

- [ ] **Step 3: Implement the recipe registry and wiring**

Create `actionSounds.js` with `actionLift`:

```js
export const ACTION_SOUNDS = Object.freeze({
  actionLift: ({ tone, noise }) => {
    noise({ dur: 0.5, vol: 0.028, cutoff: 900 });
    tone({ freq: 150, dur: 0.45, type: 'sawtooth', vol: 0.018, slide: 55 });
  }
});
```

In `sound.js`, spread it into the `createGameSound` recipe object and add:

```js
action(key) {
  sound.play(key);
}
```

In `+page.svelte`, extend `driveCue`:

```js
else if (cue.startsWith('action:')) sound.action(cue.slice(7));
```

The `DriveScene` toggle already calls `onCue(\`action:${vehicle.action.sound}\`)` from Task 3.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `pnpm test tests/unit/action-sounds.test.js`
Expected: PASS.

- [ ] **Step 5: Listen and commit**

Drive Lift, tap the button, confirm the hydraulic cue plays once per toggle and respects the SFX slider.

```bash
git add src/lib/monster-wash/actionSounds.js src/lib/monster-wash/sound.js \
  src/routes/+page.svelte tests/unit/action-sounds.test.js
git commit -m "feat: add unique procedural action cues"
```

---

## Task 6: The rest of batch 1

**Files:**
- Modify: `scripts/rig_action.py` (one `RIGS` entry per vehicle)
- Create: `static/art/drive/actions/<id>-{part,socket,icon}.webp` for each
- Modify: `src/lib/monster-wash/config.js` (one `action` per vehicle)
- Modify: `src/lib/monster-wash/actionSounds.js` (one recipe per vehicle)
- Modify: `tests/e2e/drive-actions.test.js` (add each id to the parameterized list)

**Interfaces:**
- Consumes: the pattern from Tasks 4 and 5.
- Produces: the seven batch-1 actions.

For each vehicle below:

1. Add `RIGS[id]` with the traced polygon, pivot, active pose, icon crop, wheels and socket color.
2. Run `python3 scripts/rig_action.py <id>`; inspect the part/socket/icon contact sheet.
3. Add the `action` to the vehicle in `config.js` with the script's pivot/active, the sound key and effect.
4. Add the unique recipe to `actionSounds.js`.
5. Add the id to the e2e `BATCH_ONE` list; run the action e2e.
6. Screenshot rest and active; check for ghosting, wheel chunks and pivot errors.
7. Commit `feat: add <name>'s signature action`.

| Vehicle | Part | Primitive | Active pose | Effect | Sound |
|---|---|---|---|---|---|
| Munch | rear bin + hopper | tip | rotate up/back around the rear-top hinge | trash/leaf tumble | `actionMunch` |
| Rubble | dump bed | tip | rotate up around the rear hinge | gravel pour | `actionRubble` |
| Swirl | mixer drum | spin | continuous around the drum centre | none | `actionSwirl` |
| Flurry | plow blade + mounts | raise | lift around the mid mount | snow puff | `actionFlurry` |
| Hook | crane boom + hook | raise | boom up around the rear base; hook winches | none | `actionHook` |
| Rumble | stop sign + arm | swing | swing out around the body mount | red light glow | `actionRumble` |

Sound character: Munch is a bin motor plus a trash tumble; Rubble is a hydraulic
ram plus gravel; Swirl is a low drum rumble plus slosh; Flurry is a hydraulic
lift plus snow hiss; Hook is a winch plus chain; Rumble is a sign squeak plus a
short red-light beep. Batch 1 particles reuse the existing circle palette,
extended with gravel, trash, snow and a red glow; mark the effect container
with `data-action-effect` so the e2e can assert it.

Calibration notes:

- Munch and Rubble: the socket is the dark cavity/frame that replaces the rest-pose bed/bin. It must cover the whole footprint; a missing edge is the ghost failure.
- Swirl: the drum cutout must be a full oval/circle, and the socket must cover the oval's edges when it spins.
- Flurry: the blade is in front of the front wheel; subtract the wheel disc from both part and socket.
- Hook: the boom overlaps the rear deck; the socket is the deck plate. The hook line is part of the cutout.
- Rumble: the sign is small; the socket is a bus-body patch. The red glow anchors sit on the sign.

**Batch 1 e2e list:**

```js
const BATCH_ONE = ['lift', 'munch', 'rubble', 'swirl', 'flurry', 'hook', 'rumble'];
for (const id of BATCH_ONE) {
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
```

- [ ] **Step 1: Munch**
- [ ] **Step 2: Rubble**
- [ ] **Step 3: Swirl**
- [ ] **Step 4: Flurry**
- [ ] **Step 5: Hook**
- [ ] **Step 6: Rumble**
- [ ] **Step 7: Run the full unit and action e2e suites**

Run: `pnpm test && PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js`
Expected: PASS.

- [ ] **Step 8: Commit the batch**

```bash
git add scripts/rig_action.py static/art/drive/actions src/lib/monster-wash \
  tests/e2e/drive-actions.test.js
git commit -m "feat: complete batch one signature actions"
```

---

## Task 7: Batch 1 docs, full verification and deploy

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-08-drive-signature-actions-design.md`
- Modify: `static/art/monster-wash/PROVENANCE.md`

- [ ] **Step 1: Document the system**

In `README.md`, add a short “Signature actions” paragraph: the button above GO, tap to toggle, batch 1 vehicles, unique cues, no physics changes. Update the spec status to “Batch 1 implemented” and note the calibration decisions. In `PROVENANCE.md`, add a “Drive action rigs” section with each batch-1 vehicle’s polygon, pivot, active pose, socket color and icon crop.

- [ ] **Step 2: Run the full gate**

```bash
pnpm check
pnpm test
pnpm build
PLAYWRIGHT_PORT=4274 pnpm test:e2e
```

Expected: 0 svelte-check errors; unit tests pass; build succeeds; 37+ browser tests pass, including the new action tests.

- [ ] **Step 3: Commit, push and verify the deploy**

```bash
git add -A
git commit -m "docs: document batch one signature actions"
git push origin main
```

Wait for the Vercel deployment to be READY, then open the live game, drive Lift, tap the forks, and confirm the button, part, socket and cue on a phone-sized viewport.

---

## Task 8: Batch 2 — effects-forward seven

**Files:**
- Modify: `src/lib/drive/DriveScene.svelte` (effects: smoke, water, lights, bounce)
- Modify: `scripts/rig_action.py` (Spark ladder, Rev wing)
- Modify: `src/lib/monster-wash/config.js`, `actionSounds.js`
- Modify: `tests/e2e/drive-actions.test.js`
- Create: `static/art/drive/actions/<id>-*` for Spark and Rev; icons for the effect-only vehicles

**Interfaces:**
- Consumes: the batch-1 pattern.
- Produces: seven more actions and the effect kinds `smoke`, `water`, `lights`, `bounce`.

- [ ] **Step 1: Add the effect kinds**

Extend the particle burst with `smoke`, `water` and `flame` palettes and a `lights` overlay. Add a body-bounce path for Grumble (`kind: 'bounce'`) and a small screen nudge for heavy actions. Add a `data-action-effect` attribute for the e2e.

- [ ] **Step 2: Build the seven**

| Vehicle | Part | Primitive | Effect | Sound |
|---|---|---|---|---|
| Grumble | none | bounce | dust | `actionGrumble` |
| Spark | ladder | raise | water jet | `actionSpark` |
| Sarge | none | puff | exhaust smoke | `actionSarge` |
| Cabby | none | lights | roof-sign glow | `actionCabby` |
| Splash | nozzle (optional) | spray | water jet | `actionSplash` |
| Clover | none | puff | exhaust smoke | `actionClover` |
| Rev | rear wing | tilt | exhaust flames | `actionRev` |

Effect-only vehicles need a vehicle-specific icon crop (wheel, exhaust stack, roof sign, nozzle) but no part/socket. Spark and Rev use the rig script. Add each id to the e2e list, screenshot, and commit.

- [ ] **Step 3: Run the gate and commit**

```bash
pnpm check && pnpm test && pnpm build
PLAYWRIGHT_PORT=4274 pnpm exec playwright test tests/e2e/drive-actions.test.js
git add -A
git commit -m "feat: add batch two signature actions"
```

---

## Task 9: Batch 3 — open/lights seven

**Files:**
- Modify: `src/lib/drive/DriveScene.svelte` (interior glow, kneel, leaf suction)
- Modify: `scripts/rig_action.py` (Bumble door, Scoop window, Patch doors, Doze blade, Roam roof, Gulp hose)
- Modify: `src/lib/monster-wash/config.js`, `actionSounds.js`
- Modify: `tests/e2e/drive-actions.test.js`
- Create: `static/art/drive/actions/<id>-*`

**Interfaces:**
- Consumes: the batch-1 pattern and the batch-2 effects.
- Produces: the final seven actions; all 21 vehicles have an `action`.

- [ ] **Step 1: Build the seven**

| Vehicle | Part | Primitive | Effect | Sound |
|---|---|---|---|---|
| Siren | none | lights | light-bar glow | `actionSiren` |
| Bumble | front door | open | interior light + body kneel | `actionBumble` |
| Scoop | serving window | open | cone bob + sparkle | `actionScoop` |
| Patch | rear doors | open | interior light + beacon | `actionPatch` |
| Doze | dozer blade | raise | dirt puff | `actionDoze` |
| Roam | pop-top roof | raise | interior glow | `actionRoam` |
| Gulp | hose | spray/suck | leaves pulled inward | `actionGulp` |

- [ ] **Step 2: Make the full-coverage test**

Add to `tests/unit/monster-wash-config.test.js`:

```js
it('gives every vehicle exactly one action', () => {
  for (const vehicle of VEHICLES) {
    expect(vehicle.action, vehicle.id).toBeTruthy();
    expect(validateAction(vehicle.action), vehicle.id).toEqual([]);
  }
});
```

Change the e2e `BATCH_ONE` list to all 21 ids.

- [ ] **Step 3: Run the full gate and commit**

```bash
pnpm check && pnpm test && pnpm build
PLAYWRIGHT_PORT=4274 pnpm test:e2e
git add -A
git commit -m "feat: add batch three signature actions"
```

---

## Task 10: Final verification, docs and deploy

- [ ] **Step 1: Update the docs**

README “Signature actions” section lists all 21; spec status “Implemented”; PROVENANCE includes every rig polygon/pivot/active pose/socket color; GLOSSARY already covers the vocabulary.

- [ ] **Step 2: Full gate**

```bash
pnpm check
pnpm test
pnpm build
PLAYWRIGHT_PORT=4274 pnpm test:e2e
```

Expected: 0 svelte-check errors; all unit tests pass; all browser tests pass; screenshots of at least Lift, Munch, Rubble, Swirl, Flurry, Hook, Rumble at rest and active are clean.

- [ ] **Step 3: Push and verify**

```bash
git add -A
git commit -m "docs: complete signature actions"
git push origin main
```

Wait for the Vercel deployment, then open the live game and verify three actions across three vehicles (one rigged, one effect-only, one open). Confirm the button hides at the finish and on vehicles without an action.

---

## Self-Review

**Spec coverage:** the 21-action map is in Tasks 6, 8 and 9; the button/hint/state in Task 3; the cutout/socket art in Tasks 4 and 6; unique sounds in Task 5; light effects in Tasks 8 and 9; tests and docs in Tasks 7 and 10; reduced motion, 320 px and hint persistence in Task 3; no physics changes enforced by the e2e speed check and the untouched `physics.js`.

**Type consistency:** `ACTION_KINDS`, `validateAction`, `poseAt`, `isSpin`, `action.part/socket/icon/pivot/rest/active/duration/sound/effect`, `data-vehicle-action`, `data-action-part`, `data-action-socket`, `ACTION_SOUNDS`, `sound.action(key)` are used consistently across tasks.

**Review focus:** ghost part → socket screenshot + e2e; wheel chunk → wheel-disc subtraction + screenshot; pivot → screenshot; 320 px → bounding-box e2e; hint repeats → reload e2e.

**Proportion:** batch 1 is detailed; batches 2 and 3 reuse the proven pattern with the exact vehicle/part/effect/sound table.
