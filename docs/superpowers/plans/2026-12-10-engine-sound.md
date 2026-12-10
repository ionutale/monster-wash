# Richer Engine Sound Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the two-oscillator drive engine with a warm, layered procedural motor — putt, body, air, soft idle, throttle blip — with no audio assets.

**Architecture:** A pure `enginePose` mapping computes frequencies and gains from speed/throttle/surface/max speed; `engineSound.js` turns that into a four-layer Web Audio voice with a compressor; a throwaway audition route tunes the character; `DriveScene` passes the vehicle's max speed.

**Tech Stack:** Svelte 5, Web Audio API, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-engine-sound-design.md`

## Global Constraints

- One shared engine voice for all vehicles; no per-vehicle engines in this pass.
- No audio assets, no new settings, no licensing; Web Audio only.
- Master × effects volume from `audioManager` still applies; engine stays under action SFX.
- Keep the public lifecycle: `createEngineSound(...) → { start, update, stop, dispose, duck }`.
- Put audible energy in 150–1000 Hz for phone speakers; sub is a bonus.
- Ages 2–5 friendly: no harsh buzz, no loud drone, no clipping, no zipper noise.
- Audio starts only after a user gesture; silence before the first Go.
- Do not change the wash flow, vehicle actions, or the drive physics.

## Review Focus

- **Phone-speaker audibility:** the old 38 Hz fundamental was inaudible on phones. The body (1.5F/2F) and air layers must carry the motor; verify on a phone, not just headphones.
- **Idle fatigue:** a permanent idle can become a drone. Keep it quiet, and make sure it stops on finish/exit.
- **Clipping / zipper on rapid throttle:** five layers can peak and parameter jumps can zip. Smooth with `setTargetAtTime`, keep the compressor, and toggle throttle rapidly by hand.
- **Gesture / suspended context:** no engine before a gesture; the AudioContext must resume from the Go pedal or audition button and never throw when suspended.
- **Low-end performance:** five oscillators + noise + filters must not drop frames; check the audition on a phone.

---

### Task 1: Pure engine mapping

**Files:**
- Create: `src/lib/drive/enginePose.js`
- Test: `tests/unit/engine-pose.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `ENGINE_PRESETS` — frozen `{ warm, smooth, gruff }`, each with `idleFreq`, `freqSpan`, `throttlePitch`, `chugBase`, `chugSpan`, `cutoffBase`, `cutoffSpan`, `idleGain`, `gainSpan`, `bodyGain`, `airGain`, `subGain`, `chugDepth`.
  - `enginePose({ speed = 0, maxSpeed = 420, throttle = false, surface = 'asphalt', preset = 'warm' } = {})` → `{ norm, freq, bodyFreq, chugRate, chugDepth, cutoff, gain, bodyGain, airGain, subGain }`.
  - `shouldBlip(wasThrottle, throttle, now, lastBlip, minGap = 250)` → boolean.

- [ ] **Step 1: Write the failing test**

```js
import { describe, it, expect } from 'vitest';
import { ENGINE_PRESETS, enginePose, shouldBlip } from '../../src/lib/drive/enginePose.js';

describe('engine pose', () => {
  it('idles quietly at rest', () => {
    const pose = enginePose({ speed: 0 });
    expect(pose.norm).toBe(0);
    expect(pose.freq).toBe(55);
    expect(pose.bodyFreq).toBe(110);
    expect(pose.cutoff).toBe(320);
    expect(pose.gain).toBeCloseTo(0.03);
    expect(pose.chugRate).toBe(8);
  });

  it('revs and brightens with speed', () => {
    const pose = enginePose({ speed: 420, maxSpeed: 420 });
    expect(pose.norm).toBe(1);
    expect(pose.freq).toBe(115);
    expect(pose.bodyFreq).toBe(230);
    expect(pose.cutoff).toBe(1500);
    expect(pose.gain).toBeCloseTo(0.16);
  });

  it('adds pitch and gain on throttle', () => {
    const pose = enginePose({ speed: 420, maxSpeed: 420, throttle: true });
    expect(pose.freq).toBe(121);
    expect(pose.gain).toBeCloseTo(0.18);
  });

  it('clamps over-speed and darkens in mud', () => {
    expect(enginePose({ speed: 900, maxSpeed: 420 }).norm).toBe(1);
    expect(enginePose({ speed: 420, maxSpeed: 420, surface: 'mud' }).cutoff).toBe(1410);
  });

  it('uses distinct presets', () => {
    expect(ENGINE_PRESETS.gruff.idleFreq).toBeLessThan(ENGINE_PRESETS.warm.idleFreq);
    expect(ENGINE_PRESETS.smooth.idleFreq).toBeGreaterThan(ENGINE_PRESETS.warm.idleFreq);
    expect(enginePose({ preset: 'gruff' }).freq).not.toBe(enginePose({ preset: 'smooth' }).freq);
  });

  it('blips only on a fresh throttle press', () => {
    expect(shouldBlip(false, true, 1000, 0)).toBe(true);
    expect(shouldBlip(true, true, 1000, 0)).toBe(false);
    expect(shouldBlip(false, true, 1000, 900)).toBe(false);
    expect(shouldBlip(false, false, 1000, 0)).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm vitest run tests/unit/engine-pose.test.js`
Expected: FAIL because `enginePose.js` does not exist.

- [ ] **Step 3: Implement `enginePose.js`**

Use these warm constants exactly; the smooth/gruff presets are tuning seeds:

```js
warm:   { idleFreq: 55, freqSpan: 60, throttlePitch: 6, chugBase: 8,  chugSpan: 7, cutoffBase: 320, cutoffSpan: 1180, idleGain: 0.03, gainSpan: 0.13, bodyGain: 0.9, airGain: 0.5, subGain: 0.35, chugDepth: 0.45 }
smooth: { idleFreq: 65, freqSpan: 70, throttlePitch: 5, chugBase: 12, chugSpan: 6, cutoffBase: 500, cutoffSpan: 1000, idleGain: 0.03, gainSpan: 0.11, bodyGain: 0.8, airGain: 0.4, subGain: 0.25, chugDepth: 0.30 }
gruff:  { idleFreq: 45, freqSpan: 50, throttlePitch: 7, chugBase: 6,  chugSpan: 6, cutoffBase: 260, cutoffSpan: 1040, idleGain: 0.035, gainSpan: 0.15, bodyGain: 1.0, airGain: 0.6, subGain: 0.45, chugDepth: 0.60 }
```

Mapping:
- `norm = clamp(|speed| / max(1, maxSpeed), 0, 1)`
- `freq = idleFreq + norm * freqSpan + (throttle ? throttlePitch : 0)`
- `bodyFreq = freq * 2`
- `chugRate = chugBase + norm * chugSpan`
- `cutoff = cutoffBase + norm * cutoffSpan + (surface === 'mud' ? -90 : 0)`
- `gain = min(0.2, idleGain + norm * gainSpan + (throttle ? 0.02 : 0))`
- `bodyGain`, `airGain`, `subGain`, `chugDepth` come from the preset.
- `shouldBlip` is `throttle && !wasThrottle && now - lastBlip >= minGap`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm vitest run tests/unit/engine-pose.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/enginePose.js tests/unit/engine-pose.test.js
git commit -m "feat: add pure engine pose mapping"
```

---

### Task 2: Layered engine voice and audition page

**Files:**
- Modify: `src/lib/drive/engineSound.js`
- Create: `src/routes/prototype/engine-sound/+page.svelte`

**Interfaces:**
- Consumes: `enginePose`, `shouldBlip`, `ENGINE_PRESETS` from Task 1.
- Produces: `createEngineSound({ preset = 'warm' } = {})` → same `{ start, update, stop, dispose, duck }`; `update(speed, throttle, surface, maxSpeed)` where `maxSpeed` defaults to `420`.

Graph (all Web Audio, no files):
- `mix` gain → `DynamicsCompressorNode` (`threshold -18`, `knee 20`, `ratio 4`, `attack 0.003`, `release 0.25`) → `master` gain → destination.
- **Putt:** triangle oscillator at `freq`; `chugGain` base `gain * 0.8`; a sine LFO at `chugRate` → `lfoDepth` gain (`gain * chugDepth * 0.5`) → `chugGain.gain`.
- **Sub:** sine at `freq / 2` → `subGain` (`gain * subGain`) → mix.
- **Body:** two sawtooths at `freq * 1.5` and `freq * 2`, detuned ±4 cents; `bodyGainNode` (`gain * bodyGain`) → lowpass (`cutoff`, Q 1.2) → peaking (600 Hz, Q 1, +4 dB) → mix.
- **Air:** a 2-second white-noise buffer, looped; bandpass 900 Hz (Q 0.7) → `airGain` (`gain * airGain * (0.2 + norm * 0.8)`) → mix.
- All parameters set with `setTargetAtTime(value, now, 0.06–0.12)`; no per-frame node creation.
- **Idle:** after `start()`, `update` at zero speed/no throttle targets `gain = idleGain`; `stop()` fades `master` to 0. `dispose()` stops/disconnects every node and the noise source.
- **Throttle blip:** keep `wasThrottle`/`lastBlip`; when `shouldBlip` is true, bump a dedicated `blip` gain by `+0.02` with a 120 ms decay and add `+4 Hz` to `freq` for the same window. Do not retrigger while held.
- `duckFor` keeps the current behavior (temporary 0.7 multiplier).
- `effectLevel()` stays as is.

**Audition page:** a throwaway route with:
- `data-engine-audition` root; Start/Stop button; preset buttons Warm/Smooth/Gruff; speed slider 0–420; throttle toggle; surface asphalt/mud; live readout of the pose values.
- Start calls `engine.start()`, sets `data-audition="started"`; a RAF loop calls `engine.update(speed, throttle, surface, 420)`; changing preset disposes and recreates the engine; `onDestroy` disposes.
- Prototype-only; it is not part of the production routes.

- [ ] **Step 1: Implement the layered voice in `engineSound.js`**

Replace the two-oscillator graph with the graph above; keep the module's exports and duck behavior. Use one shared `AudioContext` from `audioManager`.

- [ ] **Step 2: Build the audition page**

Create `src/routes/prototype/engine-sound/+page.svelte` with the controls above, styled with the project's dark prototype look.

- [ ] **Step 3: Verify the page starts the graph without errors**

Run: `pnpm dev --port 5180 --host 0.0.0.0`, then in Playwright open `/prototype/engine-sound`, click Start, move the speed slider, click each preset, and toggle throttle/mud.
Expected: `data-audition="started"`, no page errors, the pose readout updates.

- [ ] **Step 4: Listen and check the mix**

Desktop and phone via Tailscale: idle is quiet, speed raises pitch/brightness, throttle blips once, mud is darker, no clipping or zipper. Compare Warm/Smooth/Gruff and note the preferred preset.

- [ ] **Step 5: Run the existing gates**

Run: `pnpm test && pnpm check`
Expected: all unit/behavioral tests pass; svelte-check 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/drive/engineSound.js src/routes/prototype/engine-sound/+page.svelte
git commit -m "feat: add layered engine voice and audition"
```

---

### Task 3: Wire max speed and ship the warm preset

**Files:**
- Modify: `src/lib/drive/DriveScene.svelte`
- Modify: `src/lib/drive/enginePose.js` (only if tuning changes constants)

**Interfaces:**
- Consumes: `engine.update(speed, throttle, surface, maxSpeed)` from Task 2; `profile.maxSpeed` already exists in `DriveScene`.
- Produces: production engine driven by the selected vehicle's top speed.

- [ ] **Step 1: Pass the vehicle's max speed**

In `DriveScene.svelte`, change the frame update from:

```js
engine?.update(Math.abs(sim.vx), go, surfaceAt(course, sim.x));
```

to:

```js
engine?.update(Math.abs(sim.vx), go, surfaceAt(course, sim.x), profile?.maxSpeed ?? 420);
```

- [ ] **Step 2: Run the unit and drive tests**

Run: `pnpm test && pnpm check`
Run: `pnpm build && pnpm exec playwright test tests/e2e/drive-actions.test.js --project=app`
Expected: all pass; the drive still boots and toggles every action.

- [ ] **Step 3: Tune the warm preset by ear**

Use the audition page on a phone. If Warm needs adjustment, change only the `warm` constants in `enginePose.js`; update the exact unit expectations in `tests/unit/engine-pose.test.js` to match. Re-run `pnpm vitest run tests/unit/engine-pose.test.js`.

- [ ] **Step 4: Verify in the real drive**

Start any vehicle, press Go, release and idle, press Go quickly, drive through mud, fire an action, and mute/sfx-zero from settings.
Expected: idle is soft, revs follow speed, throttle blips once, mud is darker, action ducks, sliders silence it, no clipping.

- [ ] **Step 5: Commit**

```bash
git add src/lib/drive/DriveScene.svelte src/lib/drive/enginePose.js tests/unit/engine-pose.test.js
git commit -m "feat: drive the engine with vehicle top speed"
```

---

## Execution notes

- The feature branch is `feat/engine-sound`, off `main`. The audition route and the plan are prototype-only; exclude `src/routes/prototype/**` from any later production release.
- The design doc is `docs/superpowers/specs/2026-12-10-engine-sound-design.md`.
- The user must listen before the final preset is locked. Do not claim the tone is right from tests alone.
