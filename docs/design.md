> **Standalone extraction note:** this design was written while Monster Wash lived inside the `cozy-kids-games` hub. In this repository the game is the root route `/`, and the hub chrome is replaced by a single sound button. The game code, five steps, art and timings are unchanged.
>
> **Superseded interaction:** the one-scrub interaction below is superseded by `docs/superpowers/specs/2026-12-04-interactive-wash-design.md`; every step is now hands-on. The art, five steps and no-fail rules still apply.
>
> **Vehicle update (2026-12-05):** Grumble is joined by **Spark**, a monster fire engine, **Siren**, a monster police car, **Bumble**, a monster city bus, **Scoop**, a monster ice cream truck, **Patch**, a monster ambulance, **Sarge**, a monster army truck, and **Rubble**, a monster dump truck, chosen from a launch picker. The shared wash bay is now **Monster Motors**, a 1950s service station with a brush arch. A second mode, **Drive**, takes the same garage down a big side-scrolling course. The five-step loop, timings and no-fail rules are unchanged. See `docs/superpowers/specs/2026-12-05-second-vehicle-and-bay.md` and `docs/superpowers/specs/2026-12-05-big-drive-level-design.md`.

# Monster Wash — Design

**Date:** 2026-12-03
**Status:** Approved (2026-12-03)
**Game id:** `monster-wash`
**Route:** `/games/monster-wash`
**Home group:** Creative

## Concept

A no-fail, 60–90 second car-wash fantasy for ages 2–5. A filthy, one-eyed monster truck called **Grumble** is parked in a spooky-but-friendly farm wash bay. The child taps five big tools in order — **Suds → Scrub → Rinse → Dry → Shine** — and watches Grumble go from caked in mud to gleaming. The scrub step is hands-on: the child drags a brush across the truck and the mud lifts under their finger. The reward is a big transformation reveal, a happy eye, confetti, a short victory lap, and a single **Wash again** button.

It is a guided sequence, not free play: one active tool at a time, no wrong choices that matter, no timer, no score, no text required to play.

## Why This Game

The hub has 26 touch games but no clean-up / transformation fantasy. Car wash is a proven toddler loop because the before/after is legible at a glance, the actions are familiar, and repetition is the point. This adds:

- a strong visual payoff the hub currently lacks (dirty → clean in one session);
- a calm, spooky world that is fun rather than scary;
- a one-thumb game that works on a phone or tablet, offline, with no adult help.

**Success looks like:** a 3-year-old completes a wash unaided, taps the replay button, and does it again; a parent can hand over an offline iPad without setup.

## Goals

- Five-step guided wash with a clear, satisfying before/after.
- One hands-on scrub moment; every other step is a single tap.
- Original painted art in the spirit of the reference photos, not a copy of them.
- Works portrait-first at 390×844 and on a 1024×1366 tablet, offline, as part of the PWA.
- Delight through character, not text: a tracking, blinking eye; squelches, bubbles, sparkles.
- Fits the house patterns: `GameShell`, Fredoka, synth audio through `createGameSound`, shared settings and reduced motion.

## Non-goals

- Multiple vehicles, a garage, vehicle selection, or customisation.
- Free-play tool order, levels, stars, scores, persistence, or unlocks.
- A narrated voice, licensed characters, or a tie-in to the show in the reference.
- Drag-to-aim water, physics, or a 3D truck.
- A landing screen, tutorial text, or a parental gate (back is ordinary navigation).

## Anti-goals

- Anything scary: no jump scares, no dark shapes lunging, no punitive sounds.
- A game that needs reading, counting, or precision.
- A timed round or a fail state. Idle play must never be punished.
- Reusing frames, characters, or layouts from the reference. All art is original.

## Constraints

- SvelteKit 3 + Svelte 5, static adapter, existing `cozy-kids-games` repo.
- No new runtime dependencies; use the existing sound, settings, reduced-motion and test setup.
- PWA precache: every new asset must be cacheable and reasonably small; no CDN.
- Portrait-first composition; the PWA is portrait and Playwright runs at 390×844.
- `GameShell` supplies the back button and settings gear. The game is the playfield.
- Touch targets at least `--touch-min` (64 px); single-pointer lock on the scrub canvas.
- The dock is one row of five at ≥360 px. At 320 px it wraps to 3 + 2 and keeps 64 px targets; the stage gives up height, never target size.
- Copy in all six locales: en, it, ro, de, fr, zh.

## Approaches Considered

### A. Painted 2D, layered — chosen

Original painted background and a painted truck, with the truck split from its dirt via a silhouette mask. Dirt, foam, water and sparkles animate in canvas over the art. Closest to the storybook reference; the truck can visibly transform, blink and react. Cost: asset generation, cutout/mask work, and tuning the layer alignment.

### B. Hand-coded vector scene

The whole scene as SVG/CSS. Tiny, crisp, trivially animatable, but flat and "app-like" next to the painted reference, and slow to make convincing rust/teeth/tread texture. Rejected because the look is the product.

### C. 3D truck (Blender / Three.js)

A real truck with lighting and camera moves. Rejected: heavy on older tablets, tonally wrong for a painted picture-book world, and weeks of modelling for little benefit at this age.

## The Experience

### Entry

The game opens mid-scene, no title card. Grumble sits filthy on the wash pad, eye blinking, exhaust puffing. The five tools sit in a chunky dock at the bottom. After ~1.2 s the active tool glows and pulses. The child taps it.

### The five steps

| # | Tool | Child does | What happens | Normal | Reduced motion |
|---|------|-----------|--------------|--------|----------------|
| 1 | **Suds** 🫧 | taps | Soap jets from the bottle; foam blankets the truck and bubbles drift up. | 2.2 s | 0.35 s |
| 2 | **Scrub** 🧽 | taps Scrub, then drags on the truck | The brush arms and follows the finger; mud lifts in clean streaks; foam smears. Ends after 4 s of contact or 8 s from arming, whichever first. | ≤ 8 s | ≤ 1.2 s |
| 3 | **Rinse** 🚿 | taps | A shower sheet pours from above; suds and remaining mud wash away; puddle ripples. | 2.6 s | 0.4 s |
| 4 | **Dry** 💨 | taps | A blower whooshes; water droplets flee; the truck shivers. | 2.2 s | 0.35 s |
| 5 | **Shine** ✨ | taps | A soft cloth and three star glints; the paint saturates, headlights flash, eye goes happy. | 1.8 s | 0.35 s |

After Shine, the reveal plays: confetti, a 1.6 s victory bounce/lap in place, and a big **Wash again** button. Reduced motion skips the lap and keeps a single sparkle beat.

### Rules

- Only the active tool advances. Completed tools show a check. Future tools are dimmed but visible.
- Tapping a future tool never fails: it wobbles, plays a soft wooden tick, and makes the active tool pulse. No red, no error sound.
- Taps during an effect are ignored; the tool dock is inert for the duration.
- No timers, lives, score, or persistence. Reloading always starts a fresh dirty truck.
- Idle hint: after 6 s without input, a ghost hand taps the active tool. It repeats every 6 s. During Scrub it rubs the truck.
- Replay: a mud balloon splats Grumble, the dirt redraws from a new seed, tools reset, and the loop starts again.

### Scrub specifics

- The Scrub step still starts with a tap on the Scrub tool; that tap arms the brush and sets `phase = scrubbing`. It does **not** auto-play the wash.
- Any press or drag on the truck is a scrub: a stationary held finger counts as contact and the brush pulses in place. The 4 s contact clock starts on first contact and runs to completion even if the finger lifts and returns.
- The 8 s absolute cap starts when the tool is armed. When either clock ends, the step auto-completes; a child who never touches the truck cannot dead-end it.
- A tap on the truck with no drag still leaves a clean dab, so tapping works as a fallback for children who do not drag.
- The ghost hand demonstrates the drag after 2 s with no contact, then repeats every 4 s.
- Under reduced motion the windows shrink to 0.6 s of contact / 1.2 s total, and the ghost hand appears after 0.4 s.

### Visibility and interruption

- On `visibilitychange` to hidden, clear step timers and stop the rAF loop.
- On return, if the interrupted phase was `washing`, replay that step's effect from the start with its full duration (no half-finished effects, no dead-end).
- If the interrupted phase was `scrubbing`, redraw the dirt at the current coarse level and restart the 4 s/8 s windows. Pixel-level erasures are not preserved; this is deliberate.
- A page bfcache restore follows the same rule: restart the current step, never resume a cleared timer.

### Screen sketch

```
┌──────────────────────────────┐
│  ←                        ⚙  │  GameShell bar
│        🌕   windmill         │
│   barn        spooky trees   │  painted background
│                              │
│        ┌──────────────┐      │
│        │   GRUMBLE    │      │  truck + eye + dirt
│        │   (one eye)  │      │
│        └──────────────┘      │
│   ═════ wash pad ═════       │
│  ┌────────────────────────┐  │
│  │ 🫧  🧽  🚿  💨  ✨    │  │  tool dock (active glows)
│  └────────────────────────┘  │
└──────────────────────────────┘
```

A pictorial hanging sign with a truck and drips (no wordmark) sits behind the truck. The dock has a magenta-lit rim as a nod to the reference's tool bar.

## Look & Feel

Spooky storybook, not horror. Deep indigo sky, a huge cream moon, teal fog, crooked barn, windmill, bare trees with friendly carved faces, grinning jack-o'-lanterns, fireflies. Painted texture is visible: brushy clouds, soft edges, warm rim light. Grumble is rust-gold and teal, squat, with six oversized wheels, antlers, a jagged grille, and a big expressive eye behind the windshield. He reads as a scruffy pet, not a threat.

Palette tokens:

| Token | Value | Use |
|---|---|---|
| `--mw-sky` | `#0B1230` | top sky |
| `--mw-sky-2` | `#14556E` | horizon teal |
| `--mw-moon` | `#F4EFD6` | moon, highlights |
| `--mw-grass` | `#143B3F` | ground |
| `--mw-truck` | `#D99A3D` | truck body |
| `--mw-truck-2` | `#7A4A2E` | truck shadow/rust |
| `--mw-foam` | `#EAF7FF` | foam, bubbles |
| `--mw-water` | `#6FD8FF` | water |
| `--mw-spark` | `#FFE082` | sparkles, sign glow |
| `--mw-tray` | `#2B1030` | dock |
| `--mw-tray-rim` | `#FF4FA3` | dock rim |

Typography is Fredoka (already loaded); visible words are limited to the victory line and the replay label. The sign is pictorial.

## Art Production

All assets are generated originally for this project. The reference images are mood only — no tracing, no character copies, no show logos, no "Kids TV" marks. They exist only in the design conversation and are **not committed to the repo**. The written Look & Feel plus the art review gate are the acceptance bar, so the build does not depend on access to the photos.

### Background

Portrait 9:16 master, 1080×1920 (or 1200×2133, same ratio), WebP, under 350 KB. Composition must leave an empty wash pad in the lower center; no truck, no foreground faces, no text. Deep night farm with barn at left, windmill, moon, bare trees, fence, pumpkins, a wash pad with a drain grate. The hanging sign is a blank carved board; the UI adds a vector truck-and-drips emblem.

The background is used with `object-fit: cover` and `object-position: 50% 45%`, never letterboxed. Keep every story-critical prop — moon, sign, windmill hub, truck area, wash pad — inside a centered **safe area of 60% width × 70% height**. A 390×844 phone crops about 18% of the sides, so the barn's outer wall and the far-right tree may be cut; the moon, sign, truck and pad must survive. A 1024×1366 tablet crops about 25% of the height, so foreground grass and upper sky may be cut; the barn roof, moon, sign, truck and pad must survive. No key prop may live only in the outer 20% of either axis.

**Art review gate.** After the first background, truck cutout and mask are generated, they are shown to the author before effects or integration are built. Approval at that gate covers likeness, mood and cutout quality; a rejected truck is regenerated before any code depends on its anchors.

### Grumble

Transparent WebP cutout, ~1200×800, under 300 KB, 3/4 side view facing left, full body including wheels. **No baked face and no eye** — the windshield is an empty dark pane; the eye is an overlay. No ground shadow (added in CSS). Clean version only; dirt is procedural, so there is one truck asset, not state variants.

### Silhouette mask

A white-on-transparent PNG of the truck's full silhouette, same canvas as the truck, under 60 KB. Derived from the truck alpha (or traced from it) and checked at 100% for clean edges. This mask clips dirt and foam.

### Eye

An inline SVG component: cream sclera, amber iris, dark pupil, highlight, teal lid. Pupil tracks the last pointer within a small radius; blinks every 4–8 s; squints during Rinse and becomes a happy shape at victory. Position and size are config constants relative to the truck box, tuned after the final cutout.

### Tools

Five inline SVG icons on round glossy buttons: soap bottle, brush, shower head, blower, cloth-with-star. Each button is at least 64 px, has a visible focus ring, and a dimmed/check state. Labels live in `aria-label` only.

### Fallbacks

If the generator cannot produce transparency, render on flat `#FF00FF`, key it out with ImageMagick, despill the edges, and inspect at 100% and on a dark background. If the truck comes back with a face, paint the windshield pane over it in the cutout before deriving the mask. A truck with a baked face is a rejected asset. If the background comes back with text, regenerate or paint it out; no AI lettering ships.

### Provenance

`static/art/monster-wash/PROVENANCE.md` records the tool/model, date, prompts, source dimensions, and a line confirming the art is original and not derived from the reference frames. Raw generations stay out of the build.

## Technical Design

### Routes and files

```
src/routes/games/monster-wash/+page.svelte      orchestration, GameShell, sound, timers
src/lib/monster-wash/washMachine.js             pure state machine (unit-tested)
src/lib/monster-wash/config.js                  steps, durations, dirt levels, anchors, budgets
src/lib/monster-wash/dirt.js                    seeded splats + brush geometry (pure)
src/lib/monster-wash/particles.js               foam/water/sparkle field (canvas)
src/lib/monster-wash/sound.js                   createWashSound
src/lib/monster-wash/WashScene.svelte           background, truck stack, canvases, eye
src/lib/monster-wash/ToolDock.svelte            five buttons + ghost hand
src/lib/monster-wash/ToolButton.svelte
src/lib/monster-wash/Eye.svelte
src/lib/monster-wash/GhostHand.svelte
static/art/monster-wash/background.webp
static/art/monster-wash/truck.webp
static/art/monster-wash/truck-mask.png
static/art/monster-wash/PROVENANCE.md
static/screenshots/monster-wash.png
static/thumbs/monster-wash.webp
```

### State machine

Phases: `idle | washing | scrubbing | victory`. Step index 0–4. Tool states: `done | active | locked`.

Events (all pure in `washMachine.js`):

- `TAP(toolId)` — active and idle → `washing`; active Scrub tool and idle → `scrubbing`; future → `nudge` (no state change); done → ignored; any tap while `washing`/`scrubbing` → ignored.
- `SCRUB_START/MOVE` — visual only; `SCRUB_START` starts the 4 s contact clock.
- `SCRUB_END` — the 4 s contact clock or 8 s cap fired → `STEP_END`.
- `STEP_END` — next step or `victory`.
- `RESET(seed)` — fresh dirty state.

The component owns wall-clock timers; the machine owns what is allowed. Unit tests drive the machine directly, so no canvas or timers are needed. The machine returns a `status` string key for the `aria-live` line. Every path either returns to `idle`/`scrubbing` waiting for input or advances; there is no state that waits on a timer the component is not re-arming.

Dirt is represented coarsely in state (`1 → 0.55 → 0`) for tests and rendering decisions; the scrub canvas holds the pixel-level erasures. On resize the dirt is redrawn from the same seed; scrub erasures are not preserved across a resize in v1 (rare, acceptable).

### Stage layers

1. Background `<img>` over a gradient sky base (no blank flash).
2. Ambient CSS: moon glow, fog, fireflies.
3. Truck stack, positioned in percentages of the stage:
   - clean truck `<img>`;
   - dirt `<canvas>` clipped once by the silhouette via `destination-in`;
   - foam `<canvas>` clipped the same way;
   - `<Eye>` overlay;
   - CSS ground shadow.
4. Full-stage particle `<canvas>` (bubbles, water, sparkles, mud splats) with `pointer-events: none`.
5. Confetti / victory glints.
6. `ToolDock` (DOM, above the stage).

Canvas internal size is CSS size × `min(devicePixelRatio, 2)`, re-measured with `ResizeObserver`. A single rAF loop runs only while particles exist; it stops when the scene is idle. The scrub brush erases with `destination-out` using a soft radial stamp, throttled by distance (≈8 px) and time.

### Eye and character

`Eye.svelte` receives a look target and a mood (`idle | rinse | happy`). It moves the pupil within the iris, blinks on a seeded random schedule, and squints when water hits. During the reveal it becomes a crescent happy eye. It is decorative (`aria-hidden`); the live region carries the state.

### Audio

`createWashSound` built on `createGameSound`; every cue respects the global mute and volumes. The shared player only checks mute today, so `createGameSound` gets an optional `volume` getter (default `() => 1`) that scales each cue's gain; `createWashSound` passes `() => get(settings).sfxVolume`. Existing game adapters keep the default and their behaviour is unchanged.

- `tap` — soft wooden click.
- `suds` — short airy hiss plus two bubble pops.
- `scrub` — soft brush swish, throttled to one every ~90 ms while dragging.
- `rinse` — filtered water pour, 1.2 s.
- `dry` — rising then falling whoosh.
- `shine` — three-note triangle chime.
- `victory` — five-note jingle plus a tiny engine rev.
- `splat` — wet mud plop on replay.
- `nudge` — very soft low tick for a locked tool.

No music loop, no voice, no negative sting. Audio unlocks on the first pointer interaction (existing pattern).

### Integration

- Add `{ id: 'monster-wash', icon: '🧽', key: 'monsterWash', accent: '#FFB74D', group: 'creative' }` to the hub list.
- Add the six-locale label and step keys to `locale-extra.js`; add them to `NEW_KEYS` in `locale-parity.test.js`.
- Add a README row with the screenshot; add glossary terms to `CONTEXT.md`.
- Add `monster-wash` to `scripts/screenshots.mjs` with a hook that taps Suds and waits ~1.2 s, so the capture shows foam.
- Derive `static/thumbs/monster-wash.webp` from the screenshot with the existing pipeline; it must be a real WebP under 80 KB.
- No PWA config change: the build glob already includes `webp`/`png` and the SPA fallback covers `/games/monster-wash`.

### i18n keys

`monsterWash`, `mwSuds`, `mwScrub`, `mwRinse`, `mwDry`, `mwShine`, `mwAgain`, `mwAllClean` in en/it/ro/de/fr/zh. Visible copy: the victory line and replay label. The rest are `aria-label`/live-region strings.

### Accessibility

- A single polite live region announces each step and "All clean!"; tool buttons expose `aria-label` and `aria-disabled` when locked.
- Focus ring on the dock; keyboard activation works (the game is technically playable with Enter/Space).
- `prefers-reduced-motion`: JS effect timings drop to the reduced column, the victory lap is skipped, particles are reduced (cap 50%), and the eye does not track the pointer. CSS animations are already globally shortened.
- Contrast: tool glyphs on the dark dock at 4.5:1 or better; the current tool also pulses and scales, never color alone.
- No flashing above 3 Hz.

## Performance & Budgets

- New assets total under 800 KB: background ≤ 350 KB, truck ≤ 300 KB, mask ≤ 60 KB, thumb ≤ 80 KB.
- Particle caps: foam 60, water 80, sparkles 50, mud 24; age 2 uses 60% of each; the loop stops when empty.
- One composited truck stack; no per-frame layout reads. Canvas DPR capped at 2.
- No new JS dependencies; page JS should stay under ~20 KB gzipped.
- Full PWA offline check: open once online, go offline, reload `/games/monster-wash`, finish a wash.

## Testing

### Unit (Vitest)

- `tests/unit/monster-wash-state.test.js` — happy path through five steps; Scrub tap enters `scrubbing` while every other active tap enters `washing`; locked/future taps never advance; taps during `washing`/`scrubbing` ignored; `SCRUB_END` advances; the 8 s cap cannot dead-end; `STEP_END` at the last step reaches `victory`; `RESET` restores a dirty truck and step 0; reduced-motion durations.
- `tests/unit/monster-wash-dirt.test.js` — seeded splats are deterministic, inside the truck box, count and size in bounds; brush stamps produce a monotonic cleaned fraction on a small numeric grid.
- `tests/unit/monster-wash-config.test.js` — exactly five steps, monotonically decreasing dirt, every step has key/icon/duration, particle budgets.
- `tests/unit/game-sound.test.js` — the new optional `volume` getter scales gain and defaults to 1, so existing games are unchanged.
- `locale-parity.test.js` — all new keys present in all six locales.
- `hub-thumbnails.test.js` — automatically covers the new screenshot + thumb once both exist.

### Behavioral (Vitest, no DOM)

`tests/behavioral/monster-wash.test.js` — plays the machine end-to-end as a child would, including a locked-tool detour, and asserts the reveal state and replay.

### E2E (Playwright)

`tests/e2e/monster-wash.test.js`, with `page.emulateMedia({ reducedMotion: 'reduce' })` and `?seed=7` for determinism:

1. Hub card navigates to `/games/monster-wash`.
2. `data-step="suds"`; tapping a future tool does not advance; tapping the active tool advances to `scrub`.
3. Tap the Scrub tool; assert `data-phase="scrubbing"`; drag across the truck; wait for `rinse`; tap through `dry` and `shine`.
4. `data-phase="victory"`, live region says "All clean!", replay button visible.
5. Tap replay; `data-phase="idle"`, `data-step="suds"`, `data-washes="1"`.
6. Reload-only smoke: no console errors.
7. At 320×568, the five tools still all have 64 px hit boxes and are reachable (dock wraps 3 + 2).
8. Hide the page mid-suds, show it again, and assert the suds step re-arms and still advances; no dead-end.

### Commands

`pnpm test`, `pnpm check`, `pnpm test:e2e`, `pnpm test:e2e:pwa`.

## Out of Scope / Left to the Builder

- Exact art prompts and which generation is accepted; the design sets the acceptance criteria (composition, transparency, no face, no text, scale readability).
- Final eye anchors and truck stack percentages, tuned against the delivered cutout.
- Whether the dock is five equal circles or slightly varied like the reference; keep 64 px minimum and one active state.
- Exact particle counts within the stated caps and the internal shape of the particle engine.
- Whether the victory line is shown visually or screen-reader-only; either is acceptable if the replay button is unmistakable.
- Thumbnail derivation command (cwebp vs ImageMagick), as long as it is a real WebP under 80 KB.

## Acceptance Criteria

- A child can go from dirty to clean by tapping five tools, with one scrub drag, and reach a replayable victory in under ~20 s of interaction.
- No state can dead-end: idle hints repeat; locked taps are harmless; resize/tab switch does not break the sequence.
- Original art only; no reference frames, characters, lettering, or logos; provenance recorded.
- Works at 320×568, 390×844 and 1024×1366, offline, with sound on and off, and under reduced motion.
- `pnpm test`, `pnpm check`, `pnpm test:e2e` pass; the new route is in the hub and the README; assets are within budget.
