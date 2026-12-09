# Monster Wash

A no-fail game for ages 2–5 with two ways to play. **Wash** twenty-one painted monster vehicles — Grumble, Spark, Siren, Bumble, Scoop, Patch, Sarge, Rubble, Cabby, Rumble, Splash, Munch, Swirl, Hook, Clover, Flurry, Doze, Roam, Lift, Gulp and Rev — with **Suds → Scrub → Rinse → Dry → Shine**, or pick the same vehicle and **drive** one big side-scrolling level through street, hills, mud, a ramp, ice, bumps and a climb.

**Play:** https://monster-wash.vercel.app

![Monster Wash](docs/screenshot.png)

## Play

```sh
pnpm install
pnpm dev
```

Open the local URL. The game is also an installable PWA and works offline after the first visit.

## Two modes

The launch picker has **Wash** and **Drive** tabs over the same garage.

**Wash** is the five-step hands-on car wash at Monster Motors.

**Drive** is one big 20,000-unit side-scrolling course (five 4000-unit sections) inside a hand-built cardboard diorama: a street start, rolling hills, a mud bog crossed by a 1000-unit wooden bridge, a ramp jump, an ice patch, a bumpy field and a steep climb to a finish arch. Each vehicle gets a true side view with its own spinning wheels, plus top speed, acceleration, brake and weight. **GO** accelerates, **BRAKE** stops and holds; let go of GO and the truck coasts down to a stop. It never accelerates on its own. A 48px garage button returns to the picker at any time.

**Signature actions.** Every vehicle has a context button above GO: Grumble bounces, Spark raises its ladder and sprays, Siren flashes its light bar, Bumble slides its door open and kneels, Scoop raises its awning and sparkles, Patch opens its side door and flashes its beacon, Sarge puffs its stack, Rubble tips its bed, Cabby lights its roof sign, Rumble swings out its stop sign, Splash sprays water, Munch tips its bin, Swirl spins its drum, Hook raises its boom, Clover puffs its exhaust, Flurry lifts its plow, Doze lifts its blade, Roam raises its pop-top, Lift raises its forks, Gulp sucks in leaves and Rev tilts its wing with flames. Tap once to act, tap again to return; each has its own procedural cue. Actions are cosmetic and no-fail: no speed, grip, course or finish changes. Doors slide, awnings and roofs lift, lights glow, and smoke, water, dust, sparkles and leaves use a light particle layer.

## What makes it work

- **No fail state.** One active tool, a ghost hand after a few idle seconds, an idle fallback that finishes a step after 8 seconds, and victory buttons to replay or pick the other truck.
- **A small garage.** Twenty-one vehicles on the launch picker, each with its own painted cutout, silhouette mask and name. Victory offers **next truck** as well as **wash again**.
- **Every step is hands-on.** Soap, brush, hose, dryer and cloth follow the finger and change the truck under it: foam blooms, mud lifts, water flies, droplets vanish, sparkles follow the cloth.
- **A driving adventure.** Side-view vehicles with spinning wheels and a signature action, a cardboard world with paper trees, tape and string lights, and ramp, mud cap, coast-to-stop and stall assist while GO is held. Vehicles feel different through four readable stats.
- **A real reveal.** Foam, water, dryer droplets, sparkles, confetti, and a short victory lap (skipped under reduced motion).
- **Toddler sizing.** 64px targets, five columns on a phone, three plus two at 320px, and a portrait-first composition.
- **Sound that respects the mute.** Every cue is synthesized, including a live engine hum that rises with speed and throttle; master, music and effects sliders sit in Settings, and a speaker button stays in the top corner.
- **Six locales.** English, Italian, Romanian, German, French and Chinese strings are included.

## Stack

- SvelteKit 3 + Svelte 5, static adapter, PWA via `@vite-pwa/sveltekit`
- Canvas 2D for the wash effects, the cardboard drive world, the ground and the action particle layer; a DOM layer carries the side-view vehicle, spinning wheels and action cutouts
- Web Audio for all sound
- Vitest for unit/behavioral tests, Playwright for browser tests

## Art

All art is original and was generated locally with **FLUX.2-klein 4B (8-bit MLX)**. The backgrounds, all twenty-one vehicle cutouts, silhouette masks and generation prompts are recorded in [`static/art/monster-wash/PROVENANCE.md`](static/art/monster-wash/PROVENANCE.md). Grumble is a four-wheel pickup, Spark a classic pumper, Siren a four-door black-and-white cruiser, Bumble a long teal city bus, Scoop a pastel ice cream van with a roof cone, Patch a cream-and-red ambulance with a box body, Sarge an olive cargo truck under a canvas tarp, Rubble a yellow construction dump truck, Cabby a golden-yellow checker taxi, Rumble a yellow school bus on huge monster-truck tyres, and Splash a teal-and-steel cisterna tanker on monster wheels, and Munch a teal-and-cream rear-loader garbage truck, and Swirl a cream-and-orange cement mixer, and Hook a red-and-cream tow truck with a crane, and Clover a green-and-yellow farm tractor, and Flurry an orange snow plow with a yellow blade, and Doze a marigold bulldozer with a steel-blue blade, and Roam a sage-and-cream camper van, and Lift a sky-blue forklift with a tall charcoal mast, and Gulp a mint leaf vacuum with a charcoal trunk hose, and Rev a cobalt race coupe with a cream stripe and an orange wing. In this repo, “monster” means oversized wheels — not a creature or a face. All windshields are empty; there are no eye overlays. The drive uses new side-view cutouts for all twenty-one vehicles, spinning wheel overlays, cutout action parts with sockets, and a handmade Cardboard Rally diorama behind the canvas. The action rig originals live in `scripts/rig_source/`; the parts, sockets and icons are cut by `scripts/rig_action.py`.

## Tests

```sh
pnpm test          # unit + behavioral
pnpm check         # svelte-check
pnpm test:e2e      # app + PWA offline, Chromium
pnpm build         # static output in build/
```

## Deploy

`vercel.json` configures Vercel as a static site: `pnpm build` writes to `build/`, and all routes fall back to `index.html`. Deploy from this folder with:

```sh
vercel deploy --prod
```

## Project map

| Path | Responsibility |
|---|---|
| `src/lib/monster-wash/config.js` | Steps, timing, particle budgets, vehicle registry and wheel anchors |
| `src/lib/monster-wash/washMachine.js` | Pure five-step state machine and work meter |
| `src/lib/monster-wash/WashScene.svelte` | Painted stage, dirt/foam/detail canvases, rub engine and tool prop |
| `src/lib/monster-wash/VehiclePicker.svelte` | Launch picker, Wash/Drive tabs and one card per vehicle |
| `src/lib/drive/stats.js` | Vehicle drive stats and derived handling values |
| `src/lib/drive/course.js` | The big course, its surfaces and the compact test course |
| `src/lib/drive/terrain.js` | Height, slope, surface and progress sampling |
| `src/lib/drive/physics.js` | Pure cruise, pedals, surfaces, jump, finish and stall assist |
| `src/lib/drive/actions.js` | Signature action kinds, validation and pose interpolation |
| `src/lib/drive/DriveScene.svelte` | Cardboard canvas world, camera, side-view vehicle, spinning wheels, action cutouts, effects, pedals, garage |
| `src/lib/monster-wash/mask.js` | Truck-silhouette alpha grid |
| `src/lib/monster-wash/ToolProp.svelte` | Sponge, brush, hose, dryer and cloth props |
| `src/lib/monster-wash/particles.js` | Canvas particle field |
| `src/lib/monster-wash/sound.js` | Synth wash, rub and drive cues |
| `src/lib/monster-wash/actionSounds.js` | Per-vehicle signature action cues |
| `scripts/rig_action.py` | Cuts action parts, sockets and icons from the side art |
| `src/lib/monster-wash/actionSounds.js` | Per-vehicle signature action cues |
| `scripts/rig_action.py` | Cuts action parts, sockets and icons from the side art |
| `src/routes/+page.svelte` | Route, mode and vehicle choice, work, idle, visibility, victories |
| `tests/` | Unit, behavioral and Playwright coverage |
