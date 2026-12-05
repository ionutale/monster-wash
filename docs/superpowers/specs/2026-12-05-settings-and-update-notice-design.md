# Settings and update notice

**Date:** 2026-12-05
**Status:** Implemented

## Intent

Give a grown-up one quiet place to balance the sound and change language, and
tell the player when a new build is waiting without reloading mid-play.

## Settings view

- A gear button sits beside the sound button in every mode.
- The panel has three sliders — **Sound** (master), **Music**, and
  **Sound effects** — plus a two-column language picker for English, Italiano,
  Română, Deutsch, Français and 中文.
- Values persist in `monster-wash-settings`; language persists separately in
  `monster-wash-locale`.
- Moving any volume above zero lifts the mute. Setting the master to zero
  mutes; the sound button restores the last master level.
- Sliders are native ranges with visible percentages; the panel closes with
  Done, the X, Escape, or a tap on the backdrop.
- Music is a quiet generated wash-bay melody (no extra audio files), scaled by
  master × music. Effects use master × effects.

## Update notice

- The service worker still checks on focus and visibility.
- When a new worker takes over, a toast appears with **Cancel** and **Reload**.
- Cancel dismisses the toast and keeps the current page; Reload reloads into
  the new build. The first install never shows the toast.
- The old automatic reload on `controllerchange` is removed, so a player is
  never navigated away mid-wash or mid-drive.
