# Monster Wash

A no-fail car wash game for ages 2–5. **Grumble**, a rusty one-eyed monster truck, **Spark**, a scarlet monster fire engine, **Siren**, a black-and-white monster police car, **Bumble**, a teal monster city bus, **Scoop**, a pastel monster ice cream truck, **Patch**, a cream-and-red monster ambulance, **Sarge**, an olive monster army truck, and **Rubble**, a yellow monster dump truck, wait at **Monster Motors**, a spooky-but-friendly 1950s service-station wash bay. Pick a vehicle, then pick up five big tools — **Suds → Scrub → Rinse → Dry → Shine** — and rub each one across it to watch it go from filthy to gleaming.

**Play:** https://monster-wash.vercel.app

![Monster Wash](docs/screenshot.png)

## Play

```sh
pnpm install
pnpm dev
```

Open the local URL. The game is also an installable PWA and works offline after the first visit.

## What makes it work

- **No fail state.** One active tool, a ghost hand after a few idle seconds, an idle fallback that finishes a step after 8 seconds, and victory buttons to replay or pick the other truck.
- **A small garage.** Eight vehicles on the launch picker, each with its own painted cutout, silhouette mask, eye anchor and name. Victory offers **next truck** as well as **wash again**.
- **Every step is hands-on.** Soap, brush, hose, dryer and cloth follow the finger and change the truck under it: foam blooms, mud lifts, water flies, droplets vanish, sparkles follow the cloth.
- **A real reveal.** Foam, water, dryer droplets, sparkles, a happy eye, confetti, and a short victory lap (skipped under reduced motion).
- **Toddler sizing.** 64px targets, five columns on a phone, three plus two at 320px, and a portrait-first composition.
- **Sound that respects the mute.** Every cue is synthesized; a speaker button sits in the top corner.
- **Six locales.** English, Italian, Romanian, German, French and Chinese strings are included.

## Stack

- SvelteKit 3 + Svelte 5, static adapter, PWA via `@vite-pwa/sveltekit`
- Canvas 2D for mud, foam, water and sparkles
- Web Audio for all sound
- Vitest for unit/behavioral tests, Playwright for browser tests

## Art

All art is original and was generated locally with **FLUX.2-klein 4B (8-bit MLX)**. The background, all eight vehicle cutouts, silhouette masks, eye anchors and generation prompts are recorded in [`static/art/monster-wash/PROVENANCE.md`](static/art/monster-wash/PROVENANCE.md). Grumble is a four-wheel pickup, Spark a classic pumper, Siren a four-door black-and-white cruiser, Bumble a long teal city bus, Scoop a pastel ice cream van with a roof cone, Patch a cream-and-red ambulance with a box body, Sarge an olive cargo truck under a canvas tarp, and Rubble a yellow construction dump truck. All windshields are empty; the eye is a separate SVG overlay.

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
| `src/lib/monster-wash/config.js` | Steps, timing, particle budgets, vehicle registry and eye anchors |
| `src/lib/monster-wash/washMachine.js` | Pure five-step state machine and work meter |
| `src/lib/monster-wash/WashScene.svelte` | Painted stage, dirt/foam/detail canvases, rub engine, tool prop, eye |
| `src/lib/monster-wash/VehiclePicker.svelte` | Launch picker with one card per vehicle |
| `src/lib/monster-wash/mask.js` | Truck-silhouette alpha grid |
| `src/lib/monster-wash/ToolProp.svelte` | Sponge, brush, hose, dryer and cloth props |
| `src/lib/monster-wash/particles.js` | Canvas particle field |
| `src/lib/monster-wash/sound.js` | Synth wash and rub cues |
| `src/routes/+page.svelte` | Route, vehicle choice, work, idle fallback, visibility, victory/replay |
| `tests/` | Unit, behavioral and Playwright coverage |
