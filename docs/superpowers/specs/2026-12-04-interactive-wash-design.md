# Monster Wash — Hands-On Every Step

**Date:** 2026-12-04
**Status:** Approved (2026-12-04)
**Supersedes:** the "one hands-on scrub" scope in `docs/design.md`
**Route:** `/`

## Intent

Today the child does one physical action per wash: they drag the brush during **Scrub**. **Suds**, **Rinse**, **Dry** and **Shine** are tap-the-tool-then-watch; each runs a short animation and advances itself. The result reads as a video with a button.

This change makes the truck the thing the child works on in all five steps. The child still picks up each tool from the dock, but the step only progresses while they rub that tool across Grumble. Every rub changes the surface under their finger: foam blooms, mud lifts, water sprays, droplets fly, sparkles appear.

The guided order, the five tools, the no-fail promise, the painted art and the before/after reveal stay.

## Why

A 2–5-year-old learns by doing, not by watching a progress animation. The scrub is already the most satisfying beat because the mud disappears where the finger goes. Giving every step that same cause-and-effect makes the whole wash feel like play, and gives the child five small motor moments instead of one.

**Success looks like:** a 3-year-old taps a tool, immediately rubs it on the truck without being told, and keeps rubbing through all five steps; a parent sees the truck change under the child's hand and hears the matching sounds.

## Goals

- Every step requires rubbing the active tool on the truck; a tool tap alone never finishes a step.
- The rub leaves a local, visible change under the finger in every step.
- The active tool follows the finger so the action has a source.
- Keep the five-step guided order and the existing dock.
- Keep no-fail: idle hints, an idle completion fallback, no wrong move that blocks progress, no score.
- Keep the painted art, PWA, six locales, reduced motion, sound mute and offline behaviour.
- Keep a typical wash around 45–75 seconds; an engaged child is never cut off by a hard timer.

## Non-goals

- New mini-games, free tool order, levels, stars, scores, unlocks or persistence.
- A progress bar, percentage or timer the child must read.
- New painted art or a new truck. Tool props are vector, in the dock's chunky icon style.
- Physics, a 3D truck, drag-to-aim water or a hose that must be aimed at a target.
- Multiple vehicles, characters or wash bays.
- Keyboard rubbing in this pass. The dock remains keyboard-operable; the rub is a touch/mouse gesture.

## Anti-goals

- A step that can dead-end if the child stops rubbing.
- A gesture that needs precision, speed, a particular direction or reading.
- A punitive sound, a fail state or a timer that pressures.
- Changing the established look of the truck, background or wash bay.

## Current State

- `config.js` gives each step a fixed `washMs`; `tapTool` starts an auto-effect for four steps and a `scrubbing` phase for Scrub.
- `WashScene.svelte` owns the dirt and foam canvases, the scrub pointer path and the per-step effects. Only Scrub reads pointer movement.
- `+page.svelte` owns the wall-clock timers: a wash timer for auto steps, a contact timer and cap for Scrub.
- `sound.js` has one scrub loop cue; the other step cues are one-shot effects.
- E2E tests assume four steps advance by waiting and Scrub needs one short drag.

## Approaches Considered

### A. One rub engine, per-step surface modes — chosen

A single pointer/progress engine reports finger travel on the truck. Each step declares a mode: paint foam, erase mud/foam, spray, dry, polish. The same engine drives the tool follower, particles, sound and completion. Reuses the existing scrub path and canvases; every step feels local. Cost: a new detail layer, a tool-prop component and a state-machine change.

### B. Global progress with faded layers

Rubbing anywhere advances a single progress value; the whole foam/dirt/gloss layer fades with it. Much cheaper, but the finger would not change the surface under it. That is the exact feeling the scrub already gets right, so this would make the other steps feel less interactive, not more. Rejected.

### C. A bespoke mini-game per step

Pump soap by tapping, catch bubbles, shake the device, trace a star. More variety, but it contradicts the chosen "rub the truck in every step" model, adds discovery risk for a 2-year-old and multiplies code and tests. Rejected.

## The Experience

### Pick up, then work

1. The active tool pulses in the dock. The child taps it.
2. The tool lifts into the scene and rests over the truck; a soft pickup sound plays.
3. The child rubs the tool across the truck. The surface changes under the finger, particles and a throttled rub sound follow, and a hidden work meter fills.
4. When enough rubbing is done, a short completion flourish makes the whole truck match the step's end state, a two-note chime plays, and the next tool pulses.

The dock tap is now "pick up the tool", not "do the step". This keeps the five-beat ritual and the sequencing lesson, while the rub is the work.

### Work and no-fail

- **Work is distance-based**, not time-based: finger travel over the painted truck silhouette, normalised by the truck's width. A full swipe across the truck is 1 unit. Rubbing the empty rectangle around the truck does not count and produces no surface change or rub sound.
- Each step needs about **5 truck-widths** of travel (Scrub 6); reduced motion needs **2.5** (Scrub 3). A toddler reaches that in a few back-and-forth passes.
- Work is retained when the child lifts, so they can take a break and resume.
- The **no-fail fallback is an idle timeout, not a hard cap**: 8 s without rubbing (4 s reduced) completes the step with the same flourish. Every rub resets the timer, so a slow child who is still working is never cut off. The timer starts when the tool is picked up. This is deliberately longer than the natural rub.
- If the child has not rubbed for 2 s (600 ms reduced), a ghost hand demonstrates a rub on the truck. The tool hint in the dock still demonstrates the tap while idle.
- No progress bar. The truck's surface is the meter; the completion flourish fills in anything the child missed.

### What counts as "on the truck"

The pointer surface is the truck-stack rectangle, but the painted truck has transparent margins and silhouette holes. Work, particles and rub sounds only count where the truck mask is opaque.

The mask is already loaded for the dirt/foam layers. Precompute a small alpha grid once (e.g. 48 × 32 cells over the mask) and sample it with the pointer's normalised position. This keeps per-move cost trivial and makes the "over the truck" test unit-testable. If the mask fails to load (the truck-art 404 fallback), fall back to the rectangle so the game remains playable.

The tool prop still follows the finger anywhere in the scene; it is the work and the surface change that stop at the silhouette.

### The five steps

| Step | Tool in hand | Rub does | Finger-level change | Completion |
|---|---|---|---|---|
| **Suds** | soapy sponge | spreads foam | soft foam blooms and bubbles under the finger | foam blanket fills, foam burst |
| **Scrub** | bristle brush | lifts mud and foam | mud and foam erase under the brush, mud flecks fly | foam partly cleared, dirt drops to its scrub value |
| **Rinse** | hose nozzle | sprays water | water jet and droplets; foam melts under the finger | foam gone, dirt gone, brief water sheet, wet sheen |
| **Dry** | dryer nozzle | blows water off | droplets on the truck flee under the nozzle, air lines, Grumble shivers | droplets gone, sheen off |
| **Shine** | polishing cloth | buffs the paint | sparkles and gloss appear under the cloth | gloss on, headlights, happy eye, victory |

### Tool follower

A new `ToolProp.svelte` draws one chunky vector prop per step: sponge, brush, nozzle, dryer, cloth. It sits above the finger (so a small finger does not cover it), tilts slightly with horizontal movement, and stays at the last touch point while the step is active. It is `pointer-events: none`. Under reduced motion it does not tilt or bob.

The prop is visible for the whole working phase, including before the first touch, resting over the lower-right of the truck. That makes the tool the child just picked up obvious without text.

### Character and sound

- Grumble's eye already tracks the pointer. Add a focused squint for Scrub and a wide eye for Dry; keep the closed eye for Rinse and the happy eye at the Shine finish.
- On pickup: the existing short tap plus a step-specific pickup cue.
- While rubbing: a throttled (≈90 ms) short noise per step — squish, bristle, spray, air, squeak. No long loop.
- On completion: the existing step cue becomes the completion flourish, followed by a small two-note chime.
- Victory, replay and mute are unchanged.

### Accessibility and copy

- The rub surface keeps a clear accessible name; the live region announces the current step plus one new instruction string, `mwRub` ("Rub the tool on Grumble"), translated into all six locales.
- The dock buttons keep their labels, `aria-disabled` locked state and playful nudge.
- The tool prop and particles are decorative (`aria-hidden`).
- Reduced motion shortens the rub distance and idle timeout, removes tilt/bob/shake/confetti, and keeps every step completable.

## Technical Shape

### State

`washMachine.js` gains:

- `phase: 'working'` for every step (replacing `washing` and `scrubbing`).
- `work: 0..1` on the wash state.
- `addWork(state, amount)` — ignored unless working; clamps to 1; does not advance the step.
- `instructionKey(state)` — `mwRub` while working, otherwise `null`.
- `tapTool` sets `working` and resets `work` for every step.
- `resetWash` resets `work`.

The route finishes the step when `work >= 1` or the idle timeout fires. `finishStep` keeps its current index/victory behaviour. The idle timer is reset by every accepted rub; it is not a wall-clock maximum from pickup.

### Config

Each step declares `rub` (truck-widths), `idleMs`, `reducedRub`, `reducedIdleMs` and a surface `mode`. The old fixed `washMs` is no longer the step duration; the completion flourish timing lives in the scene.

Proposed values: Suds 5/8 s, Scrub 6/8 s, Rinse 5/8 s, Dry 5/8 s, Shine 5/8 s; reduced half distance and 4 s idle timeout. The second number is the idle timeout, not a maximum working time.

### Scene

- Keep the dirt and foam canvases and the silhouette mask.
- Add one masked `detail` canvas for Dry droplets and Shine sparkles. It is reset at the start of each step.
- Suds clears the foam canvas at pickup and paints soft foam blobs under the finger; completion calls the existing full `drawFoam`.
- Scrub erases dirt and foam under the brush, as today.
- Rinse erases foam under the nozzle and emits water; completion clears foam and fades dirt.
- Dry draws droplets on the detail canvas at pickup and erases them under the nozzle; completion clears the canvas.
- Shine paints sparkles on the detail canvas and raises the gloss with work; completion clears the detail canvas and turns on the final gloss/headlights.
- `+page.svelte` passes a `finishNonce` plus the finished step id so the scene can run the completion flourish after the state advances. `effectNonce` keeps its role for pickup/replay.
- Pointer handling keeps first-pointer lock and pointer capture; the tool prop never receives events.
- Each accepted pointer move reports whether it was over the mask plus the normalised travel. The route adds work only for over-mask moves and resets the idle timer there.

### Tab hide, bfcache and resume

The old restore path redrew the dirt/foam canvases and restarted the step. That would now disagree with retained `work` (a barely-foamed truck at 80% work, or a full blanket at 20%).

New rule: **keep both the work and the painted pixels.** On `visibilitychange`/`pagehide`, pause the idle timer, drop any in-flight pointer and keep the canvases untouched. On show/`pageshow`, clear the in-flight pointer, re-arm the idle timer and let the child continue on the surface they already changed. No canvas redraw, no work reset. A full reload still starts a fresh wash.

### Files

- `src/lib/monster-wash/config.js`
- `src/lib/monster-wash/washMachine.js`
- `src/lib/monster-wash/WashScene.svelte`
- `src/lib/monster-wash/ToolProp.svelte` (new)
- `src/lib/monster-wash/ToolDock.svelte` (in-hand state only, if needed)
- `src/lib/monster-wash/Eye.svelte`
- `src/lib/monster-wash/sound.js`
- `src/routes/+page.svelte`
- `src/lib/stores/locale-extra.js`
- `tests/unit`, `tests/behavioral`, `tests/e2e`
- `docs/superpowers/specs/2026-12-04-interactive-wash-design.md`

No new runtime dependencies. No new art assets. Vercel auto-deploy stays as configured.

## Testing

- **Unit:** every tap enters `working`; `addWork` clamps and only works while working; finish/victory/reset; config has positive rub/idle values; mask-grid sampling; `instructionKey`.
- **Behavioral:** a full play-through uses `addWork` before each `finishStep`; tapping alone leaves the step in `working`.
- **E2E:** a helper rubs back and forth inside the truck silhouette (central body band). Assert:
  - a tap alone does not advance; rubbing does;
  - rubbing the rectangle corner outside the silhouette does not add work;
  - all five steps complete by rubbing, and replay works twice;
  - the active tool prop appears and the rub hint appears after idling;
  - the idle timeout still completes a step with no rubbing (reduced motion);
  - rapid double taps, 64 px dock at 320 px, painted art, truck-404 fallback, tab hide/show, pageshow and PWA offline still pass.
- Reduced-motion thresholds keep the suite quick; no test waits on a full 8 s timeout.

## Risks

- **Canvas cost:** repainting the foam mask on every move. Cap DPR at 2 (already done), paint only while the pointer moves and mask only on paint, not erase.
- **Partial coverage vs. end state:** the completion flourish must make the truck look correct even if the child rubbed one corner. Each step's finish explicitly sets its end state.
- **Mask sampling:** precompute the alpha grid; if the mask fails, fall back to the rectangle. The grid must be rebuilt on resize, because the mask's pixel size is fixed but the pointer normalisation is not.
- **Svelte effect ordering:** state advances before the visual completion. A `finishNonce` + finished step id keeps the flourish deterministic and cancels any stale timers on the next pickup.
- **Restore mismatch:** keeping work and pixels avoids the mismatch. Do not redraw dirt/foam on resume; only reset timers and pointers.
- **Test flakiness:** distance-based work removes timer races; E2E uses reduced-motion thresholds, silhouette-safe paths and waits on `data-step`.
- **No-fail vs. passivity:** the idle timeout still lets a child advance by waiting. This is intentional for ages 2–5; the ghost hand and tool prop make rubbing the natural path.

## Open Builder Calls

- Exact foam blob size, droplet count and sparkle budget, tuned against the existing art.
- Whether the active dock tool shows a subtle work ring. Default: no ring; the truck surface is the feedback.
- Exact vector silhouettes of the five props, kept consistent with `ToolIcon.svelte`.
