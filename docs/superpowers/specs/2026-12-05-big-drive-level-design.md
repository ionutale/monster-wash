# Monster Drive — a big level for the garage

**Date:** 2026-12-05
**Status:** Implemented — Cardboard Rally look, Planck wheel physics
**Route:** `/` as a second mode

> **Implementation note (2026-12-05):** the drive ships as **Cardboard
> Rally**: a handmade cardboard diorama backdrop, side-view art for all twenty-one
> vehicles with separate spinning wheels, and manual GO/BRAKE with a
> releasing GO coasts to a stop. Jump/land/mud/finish cues ship; the engine
> hum is synthesized live from speed and throttle, and the existing master and
> effects sliders govern every cue.
>
> **Physics update (2026-12-05):** the drive now runs on **Planck.js**. The
> chassis and every wheel are rigid bodies; each wheel hangs from a
> `WheelJoint` whose motor is the throttle, whose zero-speed motor is the
> brake, and whose spring is the suspension. Terrain is a set of static chains,
> one per surface, at 2 cm per art unit, sampled every five art units. The
> painted side art rides the chassis body; the full-wheel overlays rotate at
> the truck's true ground speed (pure rolling, so they stop dead at rest) and
> do not squash or bob with the body.
> The earlier custom heightfield step was replaced; the no-fail rules below
> still hold and are covered by world-based unit tests.

## Intent

Add a second way to play alongside the wash: pick any vehicle from the
garage and drive it across one big side-scrolling level full of challenges.
Each vehicle handles differently through four numbers — top speed,
acceleration, brake and weight — and the level strings together street,
hills, mud, a jump, ice, bumps and a steep climb before a finish flag.

The request said "big lever with all sorts of challenges"; I read that as
**one big level**, not a short course or an endless runner. It is for the
same audience as the wash: ages 2–5, portrait, no fail, no reading needed.

## Why

The garage has twenty-one painted vehicles. The wash gives each one a five-step
routine; a drive gives the collection a second, faster kind of play and a
reason to try every vehicle. It reuses the strongest asset — the cutouts —
without new vehicle art.

## Goals

- One big level, roughly 1.5–2 minutes, with a clear start and a finish flag.
- All twenty-one vehicles playable, each meaningfully different.
- Street, rolling hills, mud, a ramp jump, ice, a bumpy field and a steep
  climb, with a no-fail path through every one.
- Painted look consistent with the wash, reusing the cutouts.
- 60 fps on a phone, offline PWA, portrait-first.
- Physics and terrain are pure functions with unit tests.

## Non-goals

- Steering, a track editor, multiple levels or unlocks.
- Side-view sprite art for the vehicles; the 3/4 cutouts are the look.
- Timers, scores, lives, fuel or damage.
- Persisting the selected mode or vehicle.

## Anti-goals

- A twitchy physics toy that a 3-year-old cannot finish.
- Pits or dead ends; a missed jump must never end the run.
- Tiny controls or a level that needs precise timing.
- A generic physics demo that loses the painted Monster Wash character.

## Constraints

- SvelteKit 3 + Svelte 5, static adapter, `pnpm`, one new runtime dep:
  `planck` (pure JS, no WASM).
- Portrait viewport; the existing sound button and safe areas stay.
- Existing `VEHICLES` registry is the single source of vehicle art/masks.
- The wash must keep working unchanged.

## Approaches

1. **Canvas 2D heightfield with custom arcade physics — chosen.** One canvas
   draws the parallax backdrop, terrain, vehicle and particles. Terrain is a
   sampled height function; the vehicle is a point with velocity and pitch.
   Full control, deterministic, testable without a browser, no dependency.
   Cost: hand-tuned physics and a custom camera.
2. **SVG/DOM plus CSS transforms.** Easy shapes and DOM overlays, but slope
   collision and a smooth camera still need custom math, and many particles
   get janky. Dropped.
3. **Matter.js or Planck.** Convincing wheels and suspension, but a new
   dependency, heavy tuning for the age group, and harder no-fail control.
   Dropped for the first cut; a wheel-body prototype later showed the feel was
   worth the tuning, so the drive now uses Planck (see Physics update).

## The big level

One course of **20,000 world units**, read left to right: the 4000-unit
route below repeated **five times** with a short descent between sections,
then the final finish. The camera shows roughly 700 units at a time. The
truck tops out at 250–400 units/s and GO puts a run at **65–105 seconds**;
only GO accelerates; releasing it coasts down to a stop.

| # | Zone | Units | Surface | Challenge | No-fail |
|---|---|---|---|---|---|
| 1 | Street start | 0–600 | asphalt | learn GO and BRAKE; one speed bump | flat run-out |
| 2 | Rolling hills | 600–1300 | grass | three slopes, each steeper; weight and acceleration matter | shallow crests |
| 3 | Mud bog + bridge | 1300–2700 | mud / wood | 100 units of mud, a 1000-unit wooden bridge, then 300 units of mud; heavy vehicles push through | the bridge is a clean crossing; mud remains on both banks |
| 4 | Ramp jump | 2700–2920 | wood ramp / grass | launch over a creek dip; speed sets distance | the dip is continuous terrain: short jumps land in it and climb out, long jumps reach the far bank |
| 5 | Ice patch | 2920–3200 | ice | low grip; brake and weight show up | short and flat |
| 6 | Bumpy field | 3200–3400 | grass | whoops bounce the suspension; lighter vehicles hop more | bumps shrink to a stop |
| 7 | Steep climb | 3400–3700 | grass | the short, steep hill; acceleration vs weight | stall assist after 1.5 s |
| 8 | Finish | 3700–4000 | asphalt | checkered arch, confetti, auto-stop | run always ends here |

The level is one continuous heightfield; zones are surface spans plus props
(ramp, bumps, arch), so there are no seams to load. Hills and the mud dip use
raised sines so neighbouring zones meet with matching zero slope, the bumpy
field fades in and out, and the jump descent is one smooth curve rather than
straight segments meeting in a V. The creek is a dip, not a hole: every launch
lands on terrain. Launch speed is clamped to the vehicle's top speed so the far
bank is always reachable and an overshoot lands on the upslope, not in a pit.

## Controls and camera

- The truck starts at rest. **GO** (right, hold) accelerates; **BRAKE**
  (left, hold) decelerates and holds. Release both and the truck coasts.
- The truck only accelerates while **GO** is held. Releasing it applies light
  engine braking and coast drag until the truck stops; it never accelerates on
  its own. **BRAKE** stops faster and holds on a hill.
- The assist never fights a held brake.
- Keyboard for development: Right/D = go, Left/A = brake, R = restart.
- No steering; the level drives itself left to right.
- A thin progress ribbon at the top carries a small vehicle marker toward a
  flag; no timer or score.
- A round cardboard speedometer sits between the pedals: needle, ticks and a
  digital `km/h` readout. Its dial runs to 40 km/h so the fastest trucks have
  headroom, and it reads zero when the truck is stopped.
- Camera follows with a 120-unit look-ahead, lerps vertically, and clamps to
  the course. The vehicle is drawn about 300 world units wide, tilted to the
  terrain and bobbing on bumps.
- Launch is immediate; the truck starts rolling at cruise after a one-second
  settle.

## Vehicle stats

Each vehicle gets 1–5 values. They are readable, not simulated:

| Vehicle | Top speed | Acceleration | Brake | Weight | Feel |
|---|---|---|---|---|---|
| Grumble | 3 | 4 | 3 | 4 | punchy all-rounder |
| Spark | 3 | 3 | 4 | 5 | steady heavy pumper |
| Siren | 5 | 4 | 5 | 2 | quick, light, stops on a coin |
| Bumble | 2 | 2 | 2 | 5 | slow, heavy, lots of momentum |
| Scoop | 3 | 3 | 3 | 2 | light and bouncy |
| Patch | 4 | 4 | 3 | 3 | quick and balanced |
| Sarge | 2 | 3 | 3 | 5 | torquey, heavy |
| Rubble | 2 | 2 | 4 | 5 | very heavy, strong brakes |
| Cabby | 4 | 5 | 4 | 2 | quick, nimble city cab |
| Rumble | 3 | 2 | 3 | 5 | lifted school bus on monster tyres |
| Splash | 3 | 3 | 4 | 4 | heavy cisterna tanker on monster tyres |
| Munch | 2 | 3 | 3 | 5 | heavy rear-loader on monster tyres |
| Swirl | 2 | 2 | 4 | 5 | slow, stable cement mixer on monster tyres |
| Hook | 3 | 4 | 4 | 4 | quick wrecker with a crane on monster tyres |
| Clover | 4 | 4 | 3 | 2 | light, bouncy farm tractor on monster tyres |
| Flurry | 3 | 3 | 5 | 5 | heavy snow plow on monster tyres |
| Doze | 2 | 3 | 5 | 5 | wheeled bulldozer with a front blade and rear ripper on monster tyres |
| Roam | 2 | 3 | 4 | 4 | high-top camper van with a pop-top on monster tyres |
| Lift | 2 | 3 | 5 | 3 | sky-blue forklift with a tall mast and forks on monster tyres |
| Gulp | 2 | 2 | 5 | 5 | mint leaf vacuum with a trunk hose on monster tyres |
| Rev | 5 | 5 | 3 | 2 | low cobalt race coupe with a big wing on monster tyres |

Mapping to physics (tunable):

- `maxSpeed = (60 + top * 20) * 2.5` world units/s (250–400).
- `accel = 80 + acceleration * 35`, divided by weight factor.
- `brake = 160 + brake * 45`.
- `weightFactor = 0.8 + weight * 0.12` (1.04–1.4).
- Slope force from the terrain gradient; heavier vehicles lose more speed
  uphill and gain more downhill.
- Mud caps speed at `maxSpeed * (0.35 + (5 - weight) * 0.03)` and adds drag
  inversely to weight. Ice cuts grip and brake force. Bumps add a vertical
  impulse scaled by speed and lightness.
- The ramp launches at its angle; airborne gravity is constant; landing
  squashes and rejoins the terrain.
- Fixed timestep 1/60 with an accumulator; the pure step is deterministic.

## No-fail

- Auto-start: four seconds without input starts the truck rolling toward
  the flag, like the wash's idle fallback.
- No pits: the creek is a continuous dip; every launch lands on terrain, and
  the far bank rises back to the path.
- Stall assist: after 1.5 s below 15 units/s while cruising or accelerating
  on a climb, a friendly push adds 180 units/s² for one second. It never
  engages while BRAKE is held.
- No rollovers: pitch follows the slope and lerps upright; a hard landing
  bounces.
- The finish auto-brakes and plays confetti. The run cannot be lost.

## Leaving and restarting

- A 48px **garage** button at the top-left, opposite the sound button,
  returns to the vehicle picker at any time. No confirmation; one tap. This
  is the mid-run exit and the way to change vehicles.
- Finish actions: **Drive again** (same vehicle, restart the course) and
  **Wash this truck** (switch to the wash with the same vehicle). The garage
  button also works here for another vehicle.
- Re-entering Drive always restarts the course from the beginning; there is
  no resume state.

## Reduced motion

When `prefers-reduced-motion` is set: the camera snaps rather than lerps,
the vehicle does not bob or squash (it still tilts to the slope), particles
are reduced to a trickle, and the finish has no confetti. The truck remains, and the controls behave identically.

## Mode entry and flow

- The launch picker gains a two-tab switch: **Wash** and **Drive**, each with
  an icon and a label. The title changes from "Who's getting a wash?" to
  "Who's going for a drive?"; the same vehicle cards follow.
- Choosing a card starts the active mode with that vehicle.
- Drive finish shows: **Drive again** (same vehicle) and **Wash this truck**
  (switch to the wash with the same vehicle). The garage button in the
  corner returns to the picker for another vehicle.
- The wash victory keeps its current replay + next-truck actions.

## Art and sound

- Reuse the eight 1200×800 cutouts, flipped to face right, drawn on the
  canvas with a ground shadow. Their 3/4 view is deliberate: paper-cutout
  racers, not a side-view simulation.
- **No eye overlays.** The vehicle is a DOM layer over the canvas: a wrapper
  holding the cutout image and transformed (slope tilt, bob, landing squash)
  as one unit. All vehicles read as plain painted vehicles with empty
  windshields; there are no eyes in the wash or the drive.
- One handmade **Cardboard Rally** diorama for the mode: corrugated road,
  construction-paper hills, paper trees, cotton clouds, string lights and a
  cut-paper moon, generated with the local FLUX studio. The near ground is
  cardboard texture with construction-paper surface tints, tape, printed
  lane marks and paper props.
- Each vehicle gets a true side-view cutout facing right, with one clean
  full-wheel overlay per road wheel that spins with the wheel body. The
  overlay includes tyre, tread and hub, is sized to cover the painted wheel,
  and leaves no dirt or static painted tyre showing. Sarge's spare is cargo,
  not a road wheel, so it does not spin.
- The brake pedal shows a stop hand and GO an accelerator pedal, both drawn
  as SVG icons in the game's cut-paper style.
- Each 4000-unit section carries a 1000-unit wooden bridge through a wider
  mud bog: 100 units of mud, a long clean bridge, then 300 units of mud. The
  deck is a wood surface, so the truck crosses without sinking; the mud on
  both banks still drags, dirt and splashes.
- Mud is tactile: wheels sink 10% of their diameter, throw mud clods from the
  rear wheels, and the truck accumulates brown splats and a muddy tint that
  stay until the next run. A foreground mud strip hides the sunken tyre.
- The cardboard parallax is widened and its rate scaled to the course length,
  so the backdrop covers the finish instead of exposing the sky at the end.
- Particles: dust on asphalt, mud clods, ice shavings, grass, landing puff,
  finish confetti.
- Sound: engine hum tied to speed, mud squelch, jump whoosh, landing thud,
  finish fanfare. The existing mute button governs all of it.

## Architecture

```
src/lib/drive/
  stats.js       vehicle stats + derived constants
  terrain.js     height sampling, surface lookup, course zones
  course.js      the big-level data and a compact test course
  physics.js     Planck world: chassis + wheel bodies, motors, surfaces
  DriveScene.svelte  canvas world + DOM vehicle layer, camera, input, loop
```

- `+page.svelte` owns `mode` ('wash' | 'drive') and the chosen vehicle.
- `VehiclePicker` takes `mode` and emits mode changes; the card action
  starts the active mode.
- `DriveScene` takes the vehicle, a course and callbacks (`onFinish`,
  `onExit`), and uses the registry art. The canvas draws the world; a
  positioned wrapper draws the cutout, transformed to match the
  simulation.
- The wash path is untouched; `WashScene` keeps its current props.
- A `?drive=test` query selects a short test course for browser tests; the
  real course is the default.

## Testing

- Unit: every vehicle builds a chassis and one wheel body per registry wheel;
  derived constants are finite; acceleration, braking, ice grip, ramp launch
  and landing; every vehicle finishes the test course while GO is held; a
  held brake holds on downhills; releasing GO coasts to a stop; the world
  step is deterministic.
- Browser: mode switch and title; pick a vehicle and launch Drive; GO moves,
  BRAKE slows; the speedometer rises and falls with the truck; GO reaches the
  finish on the short test course;
  garage exit returns to the picker; finish actions; wash still completes;
  offline PWA loads the mode; reduced motion path runs.
- Performance: 60 fps target; cap device pixel ratio at 2; one canvas plus
  the vehicle DOM layer.

## Size

A project: one new mode, one level, eight stat sets, a new backdrop, physics
and tests. Not a small change.

## Calls made

- **One big level**, per the answer "big level with all sorts of
  challenges", not the short course or the endless runner.
- **Canvas 2D**, for control, determinism and no new dependency.
- **Manual throttle only**: GO accelerates, BRAKE stops and holds, and
  releasing GO coasts to a stop. The truck never accelerates on its own.
- **Side-view art for all eight vehicles**, with separate spinning wheels;
  the old 3/4 cutouts remain the wash art. A side-view art pass replaced the
  first paper-cutout plan because the 3/4 view read as 2.5D and the wheels
  could not spin.
- **Cardboard Rally** was chosen from three visual prototypes (Storybook,
  Cardboard, Neon).
- **Continuous creek terrain**, so there is no pit and no over-jump failure;
  launch speed is clamped.
- **Garage button** for a one-tap exit to the picker, plus Drive again /
  Wash this truck at the finish.
- **Reduced motion** is honoured: no bob, no squash, trickle particles, no
  confetti, snapped camera.
- **Portrait camera**, zoomed out enough to see the road and the vehicle.
- **Mode tabs in the picker**, so the garage stays the single entry point.
- **No timer or score**; the finish and the ride are the reward.
