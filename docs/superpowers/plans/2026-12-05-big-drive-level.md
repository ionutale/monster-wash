# Monster Drive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second mode to Monster Wash: one big side-scrolling driving level through street, hills, mud, a jump, ice, bumps and a climb, playable with all eight vehicles and their own speed, acceleration, brake and weight.

**Architecture:** A pure simulation (`stats.js`, `course.js`, `terrain.js`, `physics.js`) drives a canvas world plus a DOM vehicle layer in `DriveScene.svelte`. The launch picker gains Wash/Drive tabs; `+page.svelte` owns the mode and vehicle choice, and shows drive finish actions. No new dependencies.

**Tech Stack:** SvelteKit 3, Svelte 5 runes, Canvas 2D, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-big-drive-level-design.md`

## Global Constraints

- SvelteKit 3 + Svelte 5 + `pnpm`; no new runtime dependencies.
- Static build, installable PWA, offline after first visit; portrait-first.
- Ages 2–5: no fail, no timer, no score, no reading required.
- The wash mode must keep working; `WashScene` props and the wash tests stay intact.
- World units: level 4000 long, finish at 3960, cruise 52 u/s, camera shows ~700 units.
- Vehicle stats are 1–5 for top speed, acceleration, brake and weight; all eight registry vehicles must have a profile.
- Physics and terrain are pure, deterministic functions with a fixed 1/60 step.
- `prefers-reduced-motion` disables bob/squash, snaps the camera, trickles particles and removes finish confetti.
- A child holding nothing must reach the flag; a held BRAKE outranks the stall assist.

## Review Focus

- **No input at all:** the truck must auto-cruise from the start line, through mud and up the climb, and reach the flag. Test in Task 3 and Task 6.
- **Held BRAKE forever:** the truck must stop and stay stopped; the stall assist must not fight it; releasing BRAKE must resume cruise. Test in Task 3.
- **A missed or maximum-speed jump:** the truck must always land on terrain, never fall through or leave the world. Test in Task 4.
- **Switching modes or vehicles mid-state:** no stale wash canvas, drive state, camera or finish overlay may leak. Test in Task 5 and Task 6.
- **Reduced motion and offline:** the drive must still reach the finish and load from the service worker with motion reduced. Test in Task 7 and Task 8.

---

### Task 1: Vehicle drive stats

**Files:**
- Create: `src/lib/drive/stats.js`
- Test: `tests/unit/drive-stats.test.js`

**Interfaces:**
- Consumes: `VEHICLES` from `src/lib/monster-wash/config.js`.
- Produces:
  - `DRIVE_STATS` — frozen map of id → `{ topSpeed, acceleration, brake, weight }` (1–5).
  - `DRIVE_CONSTANTS` — frozen `{ cruiseSpeed: 52, maxSpeedBase: 60, maxSpeedPerTop: 20, accelBase: 80, accelPerPoint: 35, brakeBase: 160, brakePerPoint: 45, weightBase: 0.8, weightPerPoint: 0.12, gravity: 900 }`.
  - `driveProfile(id)` → `{ id, topSpeed, acceleration, brake, weight, maxSpeed, accel, brakeForce, weightFactor }` or `null`.
  - Formulas: `maxSpeed = maxSpeedBase + topSpeed * maxSpeedPerTop`; `accel = accelBase + acceleration * accelPerPoint`; `brakeForce = brakeBase + brake * brakePerPoint`; `weightFactor = weightBase + weight * weightPerPoint`.

- [ ] **Step 1: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { VEHICLES } from '../../src/lib/monster-wash/config.js';
import { DRIVE_STATS, driveProfile } from '../../src/lib/drive/stats.js';

describe('drive stats', () => {
  it('gives every registry vehicle a 1-5 profile', () => {
    for (const vehicle of VEHICLES) {
      const stats = DRIVE_STATS[vehicle.id];
      expect(stats, vehicle.id).toBeTruthy();
      for (const key of ['topSpeed', 'acceleration', 'brake', 'weight']) {
        expect(stats[key], `${vehicle.id}.${key}`).toBeGreaterThanOrEqual(1);
        expect(stats[key], `${vehicle.id}.${key}`).toBeLessThanOrEqual(5);
      }
    }
  });

  it('derives finite, ordered handling values', () => {
    const siren = driveProfile('siren');
    const bumble = driveProfile('bumble');
    expect(siren.maxSpeed).toBeGreaterThan(bumble.maxSpeed);
    expect(siren.weightFactor).toBeLessThan(bumble.weightFactor);
    for (const value of Object.values(siren).filter((v) => typeof v === 'number')) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(driveProfile('nope')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/drive-stats.test.js`
Expected: FAIL — cannot resolve `src/lib/drive/stats.js`.

- [ ] **Step 3: Implement `src/lib/drive/stats.js`**

Use the eight rows from the spec: grumble `3/4/3/4`, spark `3/3/4/5`, siren `5/4/5/2`, bumble `2/2/2/5`, scoop `3/3/3/2`, patch `4/4/3/3`, sarge `2/3/3/5`, rubble `2/2/4/5`. Freeze the map and constants; return a fresh object per `driveProfile`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/drive-stats.test.js`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/stats.js tests/unit/drive-stats.test.js
git commit -m "feat: add per-vehicle drive stats"
```

---

### Task 2: Course and terrain

**Files:**
- Create: `src/lib/drive/course.js`
- Create: `src/lib/drive/terrain.js`
- Test: `tests/unit/drive-terrain.test.js`

**Interfaces:**
- Consumes: nothing beyond plain numbers.
- Produces:
  - `SURFACES` — frozen `{ asphalt, grass, mud, ice, wood }` with `{ grip, drag }`.
  - `MAIN_COURSE` — `{ id: 'monster-mile', length: 4000, finishX: 3960, surfaces: [{ from, to, surface }], ramp: { x, width, height, angle }, archX: 3920 }`.
  - `TEST_COURSE` — `{ id: 'test-mile', length: 700, finishX: 680, ... }` with every surface compacted.
  - `heightAt(course, x)` → elevation in world units (y up).
  - `slopeAt(course, x, epsilon = 1)` → `(heightAt(x+ε) - heightAt(x-ε)) / (2ε)`.
  - `surfaceAt(course, x)` → surface key.
  - `progressAt(course, x)` → clamped 0..1.

- [ ] **Step 1: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { MAIN_COURSE, TEST_COURSE } from '../../src/lib/drive/course.js';
import { heightAt, slopeAt, surfaceAt, progressAt } from '../../src/lib/drive/terrain.js';

describe('drive terrain', () => {
  it('defines the big course and a compact test course', () => {
    expect(MAIN_COURSE.length).toBe(4000);
    expect(MAIN_COURSE.finishX).toBe(3960);
    expect(TEST_COURSE.length).toBeLessThan(MAIN_COURSE.length / 4);
  });

  it('samples every surface across the course', () => {
    expect(surfaceAt(MAIN_COURSE, 300)).toBe('asphalt');
    expect(surfaceAt(MAIN_COURSE, 900)).toBe('grass');
    expect(surfaceAt(MAIN_COURSE, 1500)).toBe('mud');
    expect(surfaceAt(MAIN_COURSE, 2100)).toBe('grass');
    expect(surfaceAt(MAIN_COURSE, 2500)).toBe('ice');
    expect(surfaceAt(MAIN_COURSE, 3800)).toBe('asphalt');
  });

  it('keeps the heightfield continuous and finite', () => {
    let previous = heightAt(MAIN_COURSE, 0);
    for (let x = 0; x <= MAIN_COURSE.length; x += 10) {
      const y = heightAt(MAIN_COURSE, x);
      expect(Number.isFinite(y)).toBe(true);
      expect(Math.abs(y - previous)).toBeLessThan(6);
      previous = y;
    }
    expect(progressAt(MAIN_COURSE, 0)).toBe(0);
    expect(progressAt(MAIN_COURSE, 99999)).toBe(1);
    expect(slopeAt(MAIN_COURSE, 3400)).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/drive-terrain.test.js`
Expected: FAIL — modules missing.

- [ ] **Step 3: Implement the course and sampler**

Course zones from the spec: street 0–600, hills 600–1300, mud 1300–1900, jump 1900–2300, ice 2300–2700, bumps 2700–3100, climb 3100–3700, finish 3700–4000. Compose smooth hills with sine curves, a shallow mud dip, a creek dip around 2000–2120, whoops in the bump field, and a plateau finish. Keep the ramp as a prop from 1960–2000 rising 0→35. The surface spans must return `grass` on the ramp approach and landing. Implement `heightAt` as a pure piecewise function with smoothstep/sine segments; no randomness.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/drive-terrain.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/course.js src/lib/drive/terrain.js tests/unit/drive-terrain.test.js
git commit -m "feat: add the big drive course and terrain sampler"
```

---

### Task 3: Longitudinal physics and no-fail assist

**Files:**
- Create: `src/lib/drive/physics.js`
- Test: `tests/unit/drive-physics.test.js`

**Interfaces:**
- Consumes: `driveProfile`, `MAIN_COURSE`, `TEST_COURSE`, `heightAt`, `slopeAt`, `surfaceAt`, `SURFACES`.
- Produces:
  - `createDriveState(course, profile)` → `{ x: 0, y, vx: 0, vy: 0, airborne: false, pitch: 0, finished: false, stuckMs: 0, assistMs: 0 }`.
  - `stepDrive(state, input, dt, course, profile)` → a new state; `input` is `{ go, brake }`.
  - Constants used by tests: cruise 52, assist threshold 15, assist delay 1500 ms, assist boost 180.

- [ ] **Step 1: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { MAIN_COURSE } from '../../src/lib/drive/course.js';
import { driveProfile } from '../../src/lib/drive/stats.js';
import { createDriveState, stepDrive } from '../../src/lib/drive/physics.js';

const step = (state, input, seconds, profile, course = MAIN_COURSE) => {
  let next = state;
  for (let t = 0; t < seconds; t += 1 / 60) {
    next = stepDrive(next, input, 1 / 60, course, profile);
  }
  return next;
};

describe('drive longitudinal physics', () => {
  it('auto-cruises with no input', () => {
    const profile = driveProfile('patch');
    const state = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: false }, 4, profile);
    expect(state.vx).toBeGreaterThan(45);
    expect(state.vx).toBeLessThan(60);
  });

  it('accelerates on GO and stops on BRAKE', () => {
    const profile = driveProfile('patch');
    const cruising = createDriveState(MAIN_COURSE, profile);
    const fast = step(cruising, { go: true, brake: false }, 3, profile);
    const stopped = step(fast, { go: false, brake: true }, 3, profile);
    expect(fast.vx).toBeGreaterThan(cruising.vx + 20);
    expect(stopped.vx).toBeLessThan(1);
  });

  it('returns to cruise when both pedals are released', () => {
    const profile = driveProfile('siren');
    const stopped = step(createDriveState(MAIN_COURSE, profile), { go: false, brake: true }, 2, profile);
    const rolling = step(stopped, { go: false, brake: false }, 3, profile);
    expect(rolling.vx).toBeGreaterThan(40);
  });

  it('does not let the stall assist fight a held brake', () => {
    const profile = driveProfile('rubble');
    let state = createDriveState(MAIN_COURSE, profile);
    state = { ...state, x: 3400, vx: 0 };
    const braked = step(state, { go: false, brake: true }, 3, profile);
    expect(braked.assistMs).toBe(0);
    expect(braked.vx).toBeLessThan(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/drive-physics.test.js`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement the longitudinal step**

Auto-cruise target 52; GO target maxSpeed with `accel`; BRAKE target 0 with `brakeForce`; release eases toward cruise. Apply slope with `-gravity * slope * weightFactor * 0.35`, mud drag/cap, ice grip and drag, grass drag. Track `stuckMs` when grounded and `vx < 15` and slope > 0.15 and not braking; after 1500 ms set `assistMs = 1000` and add 180 u/s² until it expires. Clamp `vx` to [0, maxSpeed]. Keep y on `heightAt(course, x)`, pitch to `atan(slope)`. Stop at `x >= finishX`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/drive-physics.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/physics.js tests/unit/drive-physics.test.js
git commit -m "feat: add drive cruise, pedals, surfaces and stall assist"
```

---

### Task 4: Jump, landing and finish

**Files:**
- Modify: `src/lib/drive/physics.js`
- Test: `tests/unit/drive-physics.test.js`

**Interfaces:**
- Consumes: same as Task 3; `MAIN_COURSE.ramp` is `{ x: 1960, width: 40, height: 35, angle: 22 }` in degrees.
- Produces: the same `stepDrive`; adds airborne launch, gravity, landing, and finish behaviour. `state.airborne` is a boolean; `state.finished` is set once at the flag.

- [ ] **Step 1: Write the failing test**

Append these cases to the Task 3 test file, and add `import { heightAt } from '../../src/lib/drive/terrain.js';` at the top.

```js
it('launches off the ramp and lands back on terrain', () => {
  const profile = driveProfile('siren');
  let state = createDriveState(MAIN_COURSE, profile);
  state = { ...state, x: 1955, vx: profile.maxSpeed };
  let sawAir = false;
  for (let i = 0; i < 60 * 8; i += 1) {
    state = stepDrive(state, { go: true, brake: false }, 1 / 60, MAIN_COURSE, profile);
    if (state.airborne) sawAir = true;
  }
  expect(sawAir).toBe(true);
  expect(state.airborne).toBe(false);
  expect(Number.isFinite(state.y)).toBe(true);
  expect(state.y).toBeCloseTo(heightAt(MAIN_COURSE, state.x), 0);
});

it('never leaves the world on a slow jump or a full-speed jump', () => {
  for (const speed of [30, 160]) {
    const profile = driveProfile('siren');
    let state = { ...createDriveState(MAIN_COURSE, profile), x: 1955, vx: speed };
    for (let i = 0; i < 60 * 10; i += 1) {
      state = stepDrive(state, { go: true, brake: false }, 1 / 60, MAIN_COURSE, profile);
      expect(Number.isFinite(state.x)).toBe(true);
      expect(Number.isFinite(state.y)).toBe(true);
    }
    expect(state.y).toBeCloseTo(heightAt(MAIN_COURSE, state.x), 0);
  }
});

it('finishes and stops at the flag', () => {
  const profile = driveProfile('patch');
  let state = { ...createDriveState(MAIN_COURSE, profile), x: MAIN_COURSE.finishX - 20, vx: 80 };
  state = step(state, { go: true, brake: false }, 3, profile);
  expect(state.finished).toBe(true);
  expect(state.x).toBeLessThanOrEqual(MAIN_COURSE.length);
  expect(state.vx).toBeLessThan(80);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/unit/drive-physics.test.js`
Expected: FAIL — the ramp test never sees `airborne`.

- [ ] **Step 3: Implement the ramp and air step**

When grounded and `x` crosses the ramp end with `vx > 20`, set `airborne = true` and `vy = vx * sin(angle) * 0.55`. While airborne: `vy -= gravity * dt`, `y += vy * dt`, `x += vx * dt`; if `y <= heightAt(course, x)` land, set `y` to the terrain, `vy = 0`, `airborne = false`. Clamp `vx` to the profile max; never set `y` below terrain. At `x >= finishX`, set `finished` and ease `vx` to zero; clamp `x` to `finishX`. Import `heightAt` if Task 3 does not already.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/unit/drive-physics.test.js`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/physics.js tests/unit/drive-physics.test.js
git commit -m "feat: add the ramp jump, landing and finish"
```

---

### Task 5: Mode switch and the drive scene

**Files:**
- Create: `src/lib/drive/DriveScene.svelte`
- Modify: `src/lib/monster-wash/VehiclePicker.svelte`
- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/stores/locale-extra.js`
- Test: `tests/e2e/drive.test.js`

**Interfaces:**
- Consumes: `VEHICLES`, `driveProfile`, `MAIN_COURSE`, `TEST_COURSE`, `createDriveState`, `stepDrive`, `heightAt`, `surfaceAt`, `progressAt`, `Eye`.
- Produces:
  - `VehiclePicker` props: `mode` ('wash' | 'drive'), `onMode(mode)`, `onPick(id)`, and two buttons `[data-mode="wash"]` and `[data-mode="drive"]`.
  - `DriveScene` props: `vehicle`, `course = MAIN_COURSE`, `reduced = false`, `onFinish`, `onExit`.
  - Drive DOM hooks: `[data-drive]`, `[data-drive-ready]`, `[data-drive-x]`, `[data-drive-speed]`, `[data-drive-surface]`, `[data-pedal="go"]`, `[data-pedal="brake"]`, `[data-action="garage"]`, `[data-drive-progress]`.
  - `+page.svelte` state: `mode` ('wash' | 'drive') and `vehicleId`; when drive, render `DriveScene`; the wash path is unchanged.

- [ ] **Step 1: Write the failing e2e test**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "drive mode launches|brake slows" --reporter=line`
Expected: FAIL — no `[data-mode="drive"]`.

- [ ] **Step 3: Implement the mode switch, scene and copy**

- Add locale keys in six locales: `mwWashTab` ("Wash"), `mwDriveTab` ("Drive"), `mwDrivePickTitle` ("Who's going for a drive?"), `mwGo` ("Go"), `mwBrake` ("Brake"), `mwGarage` ("Back to the garage").
- Picker: add a two-button tab row above the title. Each tab sets `aria-pressed` (`true` for the active mode) and `data-mode`. The title uses `mwPickTitle` for wash and `mwDrivePickTitle` for drive. Keep `#picker-title`, `[data-vehicle]`, and the scroll list.
- Page: `let mode = $state('wash')`; pass mode to the picker; `pickVehicle` sets the vehicle and, if drive, renders `DriveScene` with `course = page.url.searchParams.get('drive') === 'test' ? TEST_COURSE : MAIN_COURSE`. Keep the wash path unchanged.
- Scene: canvas for sky/terrain/props; a DOM `.vehicle-layer` with the cutout and `<Eye>`; pedals; garage button; progress ribbon; `onMount` loads the vehicle art, starts the rAF loop; fixed 1/60 accumulator; camera `scale = width / 700`, follows x with 120 look-ahead, y lerp. Draw ground via `heightAt`, surface colors, ramp, arch. Input sets `go`/`brake`. Write `data-drive-ready`, `data-drive-x`, `data-drive-speed`, `data-drive-surface` on the root. The garage button calls `onExit`.
- The `?drive=test` course is 700 units; the scene must still work without it.

- [ ] **Step 4: Run test to verify it passes**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "drive mode launches|brake slows" --reporter=line`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/DriveScene.svelte src/lib/monster-wash/VehiclePicker.svelte \
  src/routes/+page.svelte src/lib/stores/locale-extra.js tests/e2e/drive.test.js
git commit -m "feat: add the drive mode and scene"
```

---

### Task 6: Finish, garage and wash switch

**Files:**
- Modify: `src/lib/drive/DriveScene.svelte`
- Modify: `src/routes/+page.svelte`
- Test: `tests/e2e/drive.test.js`

**Interfaces:**
- Consumes: Task 5 props/hooks; `onFinish()` fires once when `state.finished`.
- Produces: finish bar with `[data-action="drive-again"]`, `[data-action="wash-this-truck"]`; garage `[data-action="garage"]`; drive state reset on mode/vehicle switch.

- [ ] **Step 1: Write the failing e2e test**

```js
test('hands-free cruise finishes the test course and can switch to the wash', async ({ page }) => {
  await page.goto('/?drive=test');
  await page.locator('[data-mode="drive"]').click();
  await page.locator('[data-vehicle="patch"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });
  await page.locator('[data-action="wash-this-truck"]').click();
  await expect(page.locator('.monster-wash')).toBeVisible();
  await expect(page.locator('.monster-wash')).toHaveAttribute('data-vehicle', 'patch');
});

test('garage returns to the picker mid-run', async ({ page }) => {
  await page.goto('/?drive=test');
  await page.locator('[data-mode="drive"]').click();
  await page.locator('[data-vehicle="grumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await page.locator('[data-action="garage"]').click();
  await expect(page.locator('[data-testid="vehicle-picker"]')).toBeVisible();
  await expect(page.locator('[data-mode="drive"]')).toHaveAttribute('aria-pressed', 'true');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "hands-free|garage returns" --reporter=line`
Expected: FAIL — no finish actions.

- [ ] **Step 3: Implement finish and exits**

`DriveScene` calls `onFinish` once when `state.finished`; it keeps drawing but stops input. The page shows a drive bar with **Drive again** (remount/reset the scene with a new state), **Wash this truck** (reset the wash to the same vehicle, mode 'wash'), and the garage button returns to the picker with the current mode still selected. Add `data-action` hooks. Reset the drive state on every pick/mode switch so no old x/vx leaks.

- [ ] **Step 4: Run test to verify it passes**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "hands-free|garage returns" --reporter=line`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/DriveScene.svelte src/routes/+page.svelte tests/e2e/drive.test.js
git commit -m "feat: add drive finish, garage and wash switch"
```

---

### Task 7: Backdrop, motion, particles and sound

**Files:**
- Create: `static/art/drive/road.webp` (generated)
- Modify: `src/lib/drive/DriveScene.svelte`
- Modify: `src/lib/monster-wash/sound.js`
- Test: `tests/e2e/drive.test.js`

**Interfaces:**
- Consumes: background image `/art/drive/road.webp`; `prefersReducedMotion`.
- Produces: painted parallax backdrop, dust/mud/ice particles, engine/mud/jump/land/finish cues; reduced-motion behaviour (snapped camera, no bob/squash, trickle particles, no confetti).

- [ ] **Step 1: Write the failing e2e test**

```js
test('reduced motion still finishes the drive', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?drive=test');
  await page.locator('[data-mode="drive"]').click();
  await page.locator('[data-vehicle="bumble"]').click();
  await page.waitForFunction(() => document.querySelector('[data-drive-ready="true"]'));
  await expect(page.locator('[data-action="drive-again"]')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('canvas')).toHaveCount(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "reduced motion still finishes" --reporter=line`
Expected: FAIL or pass for the wrong reason; confirm the finish action does not exist yet.

- [ ] **Step 3: Generate and integrate the panorama, particles, sound and reduced motion**

- Generate one wide night-countryside road image with the local FLUX studio, following the art direction in the spec: 16:9 or wider, painted gouache, deep indigo sky, cream moon, rolling hills, the Monster Motors station in the distance, no vehicles, no text. Process to `static/art/drive/road.webp` under 400 KB. The scene loads it as the far parallax layer; if it fails, fall back to the existing sky gradient.
- Add dust/grass/mud/ice/landing particles to the canvas, capped at a small budget.
- Add engine hum (speed-controlled), mud squelch, jump whoosh, landing thud and finish fanfare to `sound.js`, respecting the existing mute.
- Under `prefers-reduced-motion`, snap the camera, disable bob/squash, reduce particles to a trickle and skip confetti.

- [ ] **Step 4: Run test to verify it passes**

Run: `PLAYWRIGHT_PORT=4274 pnpm test:e2e --project=app -g "reduced motion still finishes" --reporter=line`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add static/art/drive/road.webp src/lib/drive/DriveScene.svelte \
  src/lib/monster-wash/sound.js tests/e2e/drive.test.js
git commit -m "feat: paint the drive backdrop and add motion, particles and sound"
```

---

### Task 8: Full coverage, docs and deploy

**Files:**
- Modify: `tests/e2e/drive.test.js`
- Modify: `tests/e2e/offline-pwa.test.js`
- Modify: `README.md`, `docs/design.md`, the drive spec status, `docs/screenshot.png`
- Modify: `static/art/monster-wash/PROVENANCE.md` if the panorama is generated

**Interfaces:**
- Consumes: all earlier tasks.
- Produces: a complete test suite, updated docs and a live deployment.

- [ ] **Step 1: Add the remaining browser coverage**

Add tests for: hands-free auto-cruise from the start; GO faster than cruise; BRAKE stops and release resumes; the test course reaches the flag with no input; garage exit; finish → drive again resets x to 0; finish → wash this truck opens the wash with the same vehicle; mode tab state is `aria-pressed`; offline picker and drive scene load from the service worker.

- [ ] **Step 2: Run the full gates**

```bash
pnpm test
pnpm check
PLAYWRIGHT_PORT=4274 pnpm test:e2e
```

Expected: all unit tests pass, 0 svelte-check errors, all Playwright tests pass including the offline PWA.

- [ ] **Step 3: Update docs and screenshot**

Update the README with the second mode, the garage/mode tabs and the vehicle stat idea; mark the drive spec Implemented; add the panorama to provenance if generated; replace `docs/screenshot.png` with the picker showing the Wash/Drive tabs (or the drive in motion).

- [ ] **Step 4: Commit, merge and deploy**

```bash
git add -A
git commit -m "docs: document the drive mode"
git checkout main && git merge --ff-only feat/big-drive
git push origin main
```

Verify Vercel is READY on the new commit, then smoke the live site: pick Drive, choose a vehicle, confirm the scene mounts, GO moves, the truck finishes the test course with no input, garage returns, wash still works, no console errors, and the drive backdrop returns 200.

---

## Plan self-review

- Spec coverage: stats, course zones, auto-cruise, pedals, no-fail, ramp, finish, garage, reduced motion, eye layer, mode tabs, tests, docs. The panorama is Task 7; the eye layer is in Task 5.
- No step leaves a signature or type undefined; the names used in later tasks (`driveProfile`, `heightAt`, `stepDrive`, `createDriveState`, `MAIN_COURSE`, `TEST_COURSE`) are fixed in Tasks 1–4.
- The review focus lines each map to a test in Tasks 3, 4, 5, 6, 7.
- The plan is longer than the spec because the physics, math and scene are new; bodies are left to the implementer except where the test pins the behavior.
