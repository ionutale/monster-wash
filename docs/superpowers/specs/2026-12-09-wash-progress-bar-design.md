# Wash stage progress bar

**Date:** 2026-12-09
**Status:** Implemented
**Route:** `/`

## Goal

Give the child a visible sense of how much rubbing is left in each of the five
wash stages. A strip of five segments sits above the tool dock: finished stages
are full, the active stage fills as the child rubs, and upcoming stages stay
empty.

## Why

`wash.work` already tracks the active step from 0 to 1, but today it only drives
the cleaning effects and a `data-work` test hook. A filling bar turns that into
a concrete "keep going / almost done" cue for ages 2–5, who cannot read the
stage name. It adds no fail state: the bar only shows progress.

## Approaches considered

1. **Segmented bar above the dock (chosen).** Five equal segments, full dock
   width. Shows the whole wash at a glance and stays legible at 320 px.
2. **Mini bars under each tool.** Ties progress to its button, but the buttons
   are about 56 px wide at 320 px and the dock wraps to three columns there.
3. **Single current-stage bar.** The largest fill, but hides which stage the
   child is on and what comes next.

## Behavior

- Visible while the wash is idle or working; hidden at victory with the dock.
- Segment states derive from `wash.index` and `wash.work`:
  - `done` (index before the active one): 100%
  - `active` (current index): `phase === 'working' ? clamp(work, 0, 1) : 0`
  - `locked` (index after the active one): 0%
- The active fill updates live on every rub, with no easing lag.
- At the start the first segment is active at 0. Finishing a stage fills it and
  moves the active fill to the next segment.
- No numeric percentage on screen; the values are for assistive tech only.

## Visual

- A strip attached to the top of the dock, sharing its dark gradient and
  full-width padding, above the five tool buttons.
- Five rounded tracks, 8 px tall, 6 px gaps, dark track
  `rgba(255, 255, 255, 0.14)`.
- Fill colors: done `#6ee7b7`, active amber `#ffe082`.
- A short color crossfade when a segment finishes; no movement or pulse.
  Reduced motion removes the crossfade.
- At 320 px the five segments are about 52 px wide; the strip adds roughly
  24 px above the dock. The dock's 3-column wrap is unchanged.

## Accessibility

- The strip is a `group` labelled by the new `mwProgress` key.
- Each segment is a `progressbar` labelled with its existing step key, with
  `aria-valuemin="0"`, `aria-valuemax="100"` and a rounded `aria-valuenow`.
- No `aria-live`: the existing live region already announces stage changes.
- The colored fill is `aria-hidden`.

New key in all six locales:

| Locale | Copy |
|---|---|
| en | Wash progress |
| it | Avanzamento del lavaggio |
| ro | Progresul spălării |
| de | Waschfortschritt |
| fr | Progression du lavage |
| zh | 清洗进度 |

## Data and tests

- A pure `washProgress(state)` helper in `washMachine.js` returns the five
  segments in `STEPS` order as `{ id, state, value }`.
- Unit tests: initial state, mid-rub, finished stage, victory, clamping.
- Behavioral test: a full play-through sees each stage become active, then
  done.
- Browser tests: five segments in order; the active value rises after a rub;
  a finished segment reads 100 and the next reads 0; the strip disappears at
  victory; no horizontal overflow at 320 px.
- DOM hooks: `data-wash-progress`, `data-segment`, `data-segment-state`,
  `data-segment-value`.

## Out of scope

- Changing rub distances, stage order, the idle fallback or sounds.
- Per-vehicle progress, persistence, percentages or rewards.
- A separate whole-wash bar; the five segments already show the whole wash.

## Verification

`pnpm test`, `pnpm test:e2e` and `pnpm check`, plus a manual 320 px and 390 px
check of the strip above the dock.
