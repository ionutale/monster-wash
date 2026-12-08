# 0001 — Cutout rigs with socket layers for signature actions

**Status:** Proposed
**Date:** 2026-12-08

## Context

Every vehicle in Drive is one flat 1200×800 side-view image. The signature
action needs an authentic moving part — forks, a bin, a dump bed, a drum, a
plow blade, a crane boom, a stop sign — without repainting the underbody or
regenerating the vehicle.

The real alternatives were:

- **Pose swaps:** generate an active-pose image and crossfade.
- **Cutout rigs:** cut the moving part from the side art and animate it.
- **Effects only:** lights, sprays and puffs with no moving part.

## Decision

Use **cutout rigs for every articulated action**, with a **socket layer**.
The part is cut from the existing side art and its footprint is erased from the
base side art. The socket is a new transparent layer painted with a dark
cavity and a simple frame; it fills body-mounted holes and is transparent for
parts that hang over open air. The socket sits above the patched base and below
the part. No inpainting is required.

## Consequences

- Two new 1200×800 assets per rigged vehicle (part, socket) plus one icon.
- Each part needs a pivot and an active pose calibrated by eye.
- The base erase must cover the whole footprint; a missed edge would show a
  ghost. Body sockets must fit their cavity.
- Hinges look real, the underbody keeps its painted language, and the base art
  is never regenerated.
- More art and calibration than pose swaps; less than repainting a chassis.
- Swirl's drum still needs a circular mask, and its socket must cover the
  oval's edges when it spins.

## Alternatives

- **Pose swaps:** cheaper, but the transition reads as a dissolve, not a hinge.
  Rejected.
- **Effects only:** cheapest, but not authentic. Rejected.
- **Hybrid:** rigs for edge parts, pose pairs for large bodies. Rejected; the
  product decision is real hinges everywhere.
