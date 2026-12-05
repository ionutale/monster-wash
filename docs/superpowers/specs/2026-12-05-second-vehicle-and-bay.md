# Second vehicle and the fire-station bay

**Date:** 2026-12-05
**Status:** Implemented
**Route:** `/`

> **Bay update:** the shared bay was first the fire station, then swapped to
> **Monster Motors**, a 1950s service station with a brush-roller arch and a
> checkered forecourt. The vehicle contract and picker are unchanged.

## Goal

Add a second washable vehicle without changing the five-step, no-fail loop. The
child picks a vehicle at launch, washes it, and can move to the other one from
the victory screen.

## Decisions

- **Keep Grumble, add Spark.** Grumble remains the four-wheel pickup. Spark is
  a longer, boxier fire engine so the two silhouettes read differently at a
  glance.
- **One shared bay.** The wash bay is now **Monster Motors**, a 1950s service
  station with a brush-roller arch. Spark and Siren have a home; Grumble still
  fits the world. A per-vehicle background would double the art and split the
  scene code for little gain.
- **Picker at launch.** One large card per vehicle. No persistence: a reload
  returns to the picker, which is also the "more vehicles" surface.
- **Next truck on victory.** A second action beside the replay button returns
  to the picker and starts a fresh wash for the newly chosen vehicle.
- **No difficulty, timing or copy changes per vehicle.** Only art, mask, eye
  anchor, name and accessible label differ.

## Vehicle contract

`src/lib/monster-wash/config.js` exports a frozen `VEHICLES` list. Each entry:

| Field | Meaning |
|---|---|
| `id` | Stable key used by tests and the picker (`grumble`, `spark`, `siren`, `bumble`, `scoop`, `patch`, `sarge`, `rubble`) |
| `name` | Display name on the card (`Grumble`, `Spark`) |
| `label` | Accessible name for the wash surface |
| `art` | Painted transparent WebP, 1200×800 |
| `mask` | White silhouette with alpha, 1200×800 |
| `eye` | `{ left, top, width }` as fractions of the 3:2 truck stack |

`vehicleById(id)` returns an entry or `null`. `WashScene` takes a `vehicle`
prop and uses it for the mask URL, cutout, aria label and eye placement.

## Flow

1. Launch → picker (background, title, two cards).
2. Tap a card → wash starts at Suds with that vehicle.
3. Victory → **replay** (same vehicle) or **next truck** (picker).
4. Next pick resets the wash, seed and scene, then mounts the new vehicle.

The wash state machine is unchanged. Switching vehicles remounts the scene, so
canvas work cannot leak between vehicles.

## Accessibility and copy

- Cards are real buttons with `aria-label` naming the vehicle; the decorative
  cutout is `alt=""`.
- The picker title is an `h1`; the section is labelled by it.
- The rub hint is now vehicle-neutral in all six locales ("Rub the tool on the
  truck" and equivalents).
- New copy: `mwPickTitle`, `mwNextTruck` in English, Italian, Romanian, German,
  French and Chinese.

## Art

Both vehicles use the same pipeline: magenta-keyed FLUX.2-klein cutout, 2px
alpha erode, fit to 1200×800, mask from alpha, separate SVG eye. Prompts, seeds
and anchors are in `static/art/monster-wash/PROVENANCE.md`.

## Verification

- Unit/behavioral: registry shape, unique assets, anchors in range, picker copy
  in six locales, art budgets.
- Browser: picker shows both vehicles; Spark starts and completes a step; next
  truck returns to the picker and starts a fresh wash; Grumble's full loop and
  the offline PWA shell still pass.

## Third vehicle — Siren

Siren, a monster police car, joined on the same contract. It is a four-door
black-and-white sedan with a red-and-blue roof bar, chrome grille and a star
badge, so the police read survives at card size. Its art is bottom-aligned in
the 1200×800 canvas to meet the scene's painted shadow. No code changed beyond
the registry entry; the picker renders a third card automatically.

## Fourth vehicle — Bumble

Bumble, a long teal city bus with a cream roof, coral beltline, blank
destination sign, folding door and a row of windows, joined on the same
contract. Its art is bottom-aligned to meet the scene shadow and its eye sits
in the left windshield pane. The picker renders a fourth card; all four still
fit at 320×568.

## Fifth vehicle — Scoop

Scoop, a pastel cream-and-pink ice cream van with a striped serving awning and a
giant soft-serve cone on the roof, joined on the same contract. Its art is
bottom-aligned and its eye sits in the cab windshield.

## Sixth vehicle — Patch

Patch, a cream-and-red ambulance with a tall patient box, red medical crosses
and a roof light bar, joined on the same contract. Its eye sits in the cab
windshield. With six cards the picker was compacted (92px cards, 82px art) so
all six fit at 390×844.

## Seventh vehicle — Sarge

Sarge, an olive-drab cargo truck with a cream canvas tarp, white star, spare
tire and six knobby wheels, joined on the same contract. Seven cards no longer
fit at 390×844, so the card list scrolls inside the picker at every height
while the title and background stay fixed.

## Eighth vehicle — Rubble

Rubble, a yellow construction dump truck with hazard stripes, a beacon and a
large empty dump bed, joined on the same contract. Its eye sits in the cab
windshield. The scrolling picker handles the eighth card unchanged.

## Out of scope

- Vehicle selection persistence or profiles.
- A larger garage, unlocks, or vehicle-specific steps.
- Per-vehicle backgrounds or palettes.
