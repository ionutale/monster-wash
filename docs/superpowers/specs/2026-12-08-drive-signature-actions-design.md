# Monster Drive — a signature action for every vehicle

**Date:** 2026-12-08
**Status:** Implemented — all 21 actions live (2026-12-09)
**Route:** `/` in Drive mode

## Intent

Every vehicle in Drive gets one **signature action**, triggered by a contextual
button above GO. The action is a toy-like, no-fail behaviour for ages 2–5:
recognisable for the vehicle, visually clear, with its own sound. It may use
particles, glow and a small screen nudge, but it never changes speed, grip,
collisions or the finish.

Lift raises and lowers its forks. Munch lifts its rear bin and tips it back.
Rubble tips its dump bed. Swirl spins its drum. Flurry lifts its plow. Hook
raises its boom and winches the hook. Rumble swings out its stop sign.

## Why

The garage has 21 vehicles, each with a distinct silhouette and four handling
numbers. Drive currently differentiates them only by how they move. A signature
action gives each vehicle a job you can recognise and a reason to try them all;
it makes the drive feel like playing with the toy, not only steering it.

## Goals

- All 21 vehicles have exactly one signature action.
- The action reads at a glance: a child can tell what the vehicle does.
- No fail, no new physics, no reading.
- The action button is in the same place for every vehicle.
- Every action has a unique procedural cue.
- 60 fps on a phone, offline PWA, portrait-first.
- Reduced motion still communicates the active state.

## Non-goals

- Steering, new levels, scoring, unlocks or timers.
- Actions that change handling, terrain, grip, collisions or the finish.
- New full-body vehicle art; only part, socket and icon layers.
- Recorded audio assets.
- Actions in the wash scene or the picker.

## Anti-goals

- A button that moves or behaves differently per vehicle.
- An action that can make the child lose, stall or get stuck.
- A dead button on a vehicle whose action is not built yet.
- A part that leaves a visible ghost or hole when it moves.

## Constraints

- Ages 2–5, portrait 390×844, usable at 320 px.
- No reading required: icon-only button with an aria-label.
- **Light world effects only:** particles, glow, a small screen nudge and audio.
  No simulation changes.
- Existing drive physics, level and tests stay intact.
- One rAF loop; no second render loop.
- The existing SFX slider and mute govern every cue.
- Reduced motion: snap the part, show a static hint ring and a persistent button
  active style, keep a visible spin pose, and skip particles and nudge.

## The action map

| Vehicle | Action | Primitive | Batch |
|---|---|---|---|
| Grumble | suspension bounce + dust | bounce | 2 |
| Spark | ladder raises + water jet | raise + spray | 2 |
| Siren | light bar flashes + siren chirp | lights | 3 |
| Bumble | door slides open + bus kneels | open | 3 |
| Scoop | awning raises + sparkle | open | 3 |
| Patch | side door opens + beacon | open + lights | 3 |
| Sarge | exhaust smoke + air horn | puff | 2 |
| Rubble | dump bed tips, gravel pours | tip | 1 |
| Cabby | amber roof sign lights + horn | lights | 2 |
| Rumble | stop sign extends + red lights | swing + lights | 1 |
| Splash | rear hose sprays water | spray | 2 |
| Munch | rear bin lifts and tips | tip | 1 |
| Swirl | mixer drum spins | spin | 1 |
| Hook | crane boom raises, hook winches | raise | 1 |
| Clover | exhaust puff + engine rev | puff | 2 |
| Flurry | plow blade lifts/drops + snow puff | raise | 1 |
| Doze | dozer blade lifts/drops + dirt puff | raise | 3 |
| Roam | pop-top raises, interior glows | raise/open | 3 |
| Lift | fork carriage raises/lowers | raise | 1 |
| Gulp | hose extends, leaves suck in | spray/suck | 3 |
| Rev | wing tilts + exhaust flames | tilt + puff | 2 |

## Interaction

- A 68 px round action button sits above GO at
  `right:14px; bottom:calc(112px + safe-bottom)`, z-index 9. This clears the
  speedometer's centre column and the 320 px layout.
- The icon is the vehicle's moving part for rigged vehicles, or a simple
  painted glyph for effect-only vehicles.
- **Tap to toggle:** rest → active, active → rest. A tap mid-transition reverses
  from the current pose. A 120 ms guard prevents flicker from rapid taps.
- The action is available while driving, on any surface, in the air, and while
  GO or BRAKE is held. It never pauses the run.
- The action resets to rest when the vehicle changes, the drive restarts, or
  the run finishes.
- The button hides at the finish and on vehicles whose action is not built.
- **One-time pulse:** the first time each vehicle is driven, the button pulses
  for 2.5 s. Seen vehicle ids are stored in `localStorage` under
  `mw:action-hint`. If storage is unavailable, it pulses once per session.
- Reduced motion: no pulse animation (use a static ring for the hint), no
  particles or nudge; the part snaps to its active pose.

## Art model — cutout rigs with sockets

Every articulated action uses two new 1200×800 transparent layers aligned 1:1
with the existing side art:

1. **Part** — the moving pixels cut from the side art, with a feathered alpha
   and a soft 1–2 px shadow.
2. **Socket** — a painted dark cavity with a simple frame or ram line. It sits
   above the base art and below the part. Body-mounted parts (beds, bins,
   drums, blades with a mount, booms) get a cavity; parts that hang over open
   air (Lift's forks) get a transparent socket.

The part footprint is **erased from the base side art** so a moved part never
leaves a painted ghost behind it. The original side art is kept in
`scripts/rig_source/<id>-side.webp`; the runtime side art is the patched base.
No inpainting is needed.

Stack inside `.vehicle-layer`:

```
patched base side art (part footprint erased)
  socket layer (body cavity, or transparent for open-air parts)
    part layer
      effects (particles / glow)
```

The part is a sibling of `.vehicle-body`, like the wheels, so it inherits the
chassis pitch and translate but not the body bob or squash. The transform
origin is the normalized pivot; the active pose is a translation and/or
rotation from rest. Spin actions rotate continuously around the pivot.

The socket is what makes the “dark socket + simple frame” choice work: when
the part lifts, the socket is revealed instead of the rest-pose painting. The
socket palette is graphite and deep teal, with one lighter frame line, so it
reads as machinery rather than a hole. The rig tool traces the part with one
or more polygons and can key it to the vehicle's paint (Lift's yellow, Flurry's
yellow blade, Hook's blue boom) so no tyre or fender pixels travel with it.

Icons are 128×128 crops of the moving part (or a recognisable detail), so the
button is literal. Effect-only vehicles get a simple painted glyph later.

Assets live in `static/art/drive/actions/`:

```
<id>-part.webp
<id>-socket.webp
<id>-icon.webp
```

## Data model

```js
action: Object.freeze({
  id: 'forks',
  kind: 'raise',                 // raise | tip | spin | swing | open |
                                 // lights | spray | puff | bounce | tilt
  label: 'Raise the forks',
  part: '/art/drive/actions/lift-part.webp',
  socket: '/art/drive/actions/lift-socket.webp',
  icon: '/art/drive/actions/lift-icon.webp',
  pivot: { x: 0.34, y: 0.62 },
  rest: { dx: 0, dy: 0, angle: 0 },
  active: { dx: 0, dy: -0.18, angle: 0 },
  duration: 700,
  sound: 'action-lift',
  effect: null
})
```

- `dx` and `dy` are fractions of art width; `angle` is degrees.
- `part` and `socket` are optional for effect-only actions.
- `effect` is `{ kind, anchor, direction, amount }` for particles or glow.
- `sound` keys a recipe in `sound.js`.
- `duration` is 200–1500 ms; spin is continuous while active.
- Config tests assert: rigged actions have part, socket and icon; pivots are
  inside 0..1; durations are in range; sound keys are unique; effect kinds are
  known; every vehicle has an action entry.

## Sound

- One unique procedural recipe per vehicle, no audio assets. Families share
  synthesis ideas but each vehicle gets its own pitch, envelope and noise
  colour: hydraulic, motor, gravel, water, snow, smoke, beep, clunk, squeak.
- `DriveScene` emits `onCue('action:<sound>')`; `+page.svelte` routes it to
  `sound.action(key)`.
- Recipes respect `sfxVolume` and mute. The engine hum ducks 2–3 dB while an
  action cue plays.
- The first tap unlocks the audio context through the existing path.

## Effects

- **Particles:** gravel, snow, dust, water, smoke, leaves, sparkles and trash.
  The action fx layer is a third z4 canvas with a 70-particle cap; the ground
  dust/mud system stays on z1. Palettes are per kind, not a generic fallback.
- **Glow:** CSS radial gradients/box-shadows for light bars and roof signs; no
  canvas cost.
- **Screen nudge:** 2.5 px for the Rubble/Munch actions; off under reduced
  motion. The button's active style and `aria-pressed` give every action a
  visible state even when particles are skipped.
- No decals, no terrain changes, no physics.

## Architecture

- `src/lib/drive/actions.js` (new): pure action state and pose functions
  (`poseAt`, `toggleAction`, `resetAction`, `isMoving`), plus the action map
  validation.
- `src/lib/monster-wash/config.js`: add `action` to each `VEHICLES` entry.
- `DriveScene.svelte`: action state, button, part/socket layers, particle and
  glow hooks, `onCue`.
- `+page.svelte`: route the action cue.
- `monster-wash/sound.js`: per-vehicle action recipes.
- `physics.js`: untouched.
- Tests: `tests/unit/drive-actions.test.js`,
  `tests/unit/monster-wash-config.test.js`,
  `tests/e2e/drive-actions.test.js`.

## Batch plan

All 21 are implemented and deployed.

- **Batch 1 — rig-heavy seven:** Lift, Munch, Rubble, Swirl, Flurry, Hook,
  Rumble. Proves raise/lower, tip, spin and swing first.
- **Batch 2 — effects-forward seven:** Grumble, Spark, Sarge, Cabby, Splash,
  Clover, Rev.
- **Batch 3 — open/lights seven:** Siren, Bumble, Scoop, Patch, Doze, Roam,
  Gulp.

Each batch shipped with art, icons, sounds, config, tests, docs and a deploy.

## Acceptance criteria

- The action button appears above GO for every vehicle in the batch, with the
  right icon, and is hidden for vehicles whose action is not built.
- Tap toggles the part/effect; a second tap returns it; rapid taps do not
  flicker.
- The part footprint is erased from the base: no ghost and no visible hole.
  Body sockets fill the cavity; open-air parts use a transparent socket.
- The action does not change speed, position, grip or the finish beyond
  normal simulation noise.
- Each action has its own cue, respecting the SFX slider and mute.
- The one-time pulse appears on the first drive of each vehicle only.
- Reduced motion snaps the part and skips particles and nudge.
- The button hides on the victory screen.
- 60 fps on a phone; no new rAF loop; particle cap respected.
- Unit, browser and screenshot checks pass for the batch.

## Risks

- Cutout edges and ghosting; the base erase must cover the whole footprint,
  and body sockets must fit their cavity.
- Pivot calibration per vehicle; the first seven need the most care.
- Icon legibility at 68 px.
- Unique cues overlapping the engine; ducking and low mix.
- Button crowding at 320 px; verify against the speedometer.
- One-time hint storage; fall back to per-session.
- Actions while airborne or pitched; the part stays rigid with the chassis.

## Approaches considered

- **Pose swaps** (generate an active pose and crossfade): fast and consistent,
  but reads as a dissolve rather than a hinge. Rejected.
- **All cutout rigs** (chosen): authentic hinges with a socket layer; more art
  and pivot calibration.
- **Hybrid** (rigs for edge parts, pose pairs for large bodies): rejected; the
  user wants real hinges everywhere.
- **Effects only**: cheapest, but not authentic. Rejected.
- **Primitive icons** vs. **vehicle-specific icons**: the latter is chosen.
- **Family sounds** vs. **unique per vehicle**: the latter is chosen.
- **One big release** vs. three batches: batches, continued straight through.

## Left to the builder

- Exact pivot and active pose per vehicle.
- Socket frame style and palette per vehicle, within the shared graphite/teal
  language.
- Exact procedural recipe for each cue.
- Whether the aiu-media listing should mention the actions later.
