# Monster Wash

A no-fail car wash game for ages 2–5. Grumble, a rusty one-eyed monster truck, sits in a spooky-but-friendly farm wash bay. Tap five big tools — **Suds → Scrub → Rinse → Dry → Shine** — drag the brush across the mud, and watch him go from filthy to gleaming.

**Play:** https://monster-wash.vercel.app

![Monster Wash](docs/screenshot.png)

## Play

```sh
pnpm install
pnpm dev
```

Open the local URL. The game is also an installable PWA and works offline after the first visit.

## What makes it work

- **No fail state.** One active tool, a ghost hand after a few idle seconds, a scrub that auto-finishes after 8 seconds, and a single circular replay button.
- **One hands-on moment.** Scrub follows the finger and lifts mud and foam under the brush.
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

All art is original and was generated locally with **FLUX.2-klein 4B (8-bit MLX)**. The background, truck cutout, silhouette mask and generation prompts are recorded in [`static/art/monster-wash/PROVENANCE.md`](static/art/monster-wash/PROVENANCE.md). The truck is a four-wheel pickup with a dark empty windshield; the eye is a separate SVG overlay.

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
| `src/lib/monster-wash/config.js` | Steps, timings, scrub windows, particle budgets, eye anchor |
| `src/lib/monster-wash/washMachine.js` | Pure five-step state machine |
| `src/lib/monster-wash/WashScene.svelte` | Painted stage, dirt/foam canvases, scrub, eye, effects |
| `src/lib/monster-wash/particles.js` | Canvas particle field |
| `src/lib/monster-wash/sound.js` | Synth wash cues |
| `src/routes/+page.svelte` | Route, timers, visibility, victory/replay |
| `tests/` | Unit, behavioral and Playwright coverage |
