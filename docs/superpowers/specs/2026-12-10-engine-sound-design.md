# Engine sound — richer tone design (2026-12-10)

## Intent

The drive currently has one shared engine note for all 21 vehicles: a 38 Hz saw plus a 91 Hz square through a single low-pass, with pitch and volume following speed and throttle. It reads as a thin buzz — no low putt, no harmonic body, no air, no idle. This change makes the motor richer and more believable while staying friendly for ages 2–5 and safe on phone speakers.

## Goals

- A warm, chuggy truck motor: clearly an engine, rich in the low-mid, no harsh buzz.
- A soft idle after the first Go, not silence at rest.
- Speed and throttle still drive pitch, volume and brightness.
- Same single engine voice for every vehicle for now.
- No audio assets, no new settings, no licensing; keep it offline-safe.

## Non-goals

- Per-vehicle engine voices (future; the stats already support it).
- Recorded engine loops or samples.
- Music, new sliders, or a dedicated engine volume.
- Exhaust pops, gear-shift SFX, or turbo noises.

## Anti-goals

- A constant loud drone that fatigues parents.
- Harsh high harmonics, clipping, or zipper noise.
- Audio starting before a user gesture.
- A voice so heavy it masks the wash/action cues.

## Constraints

- `src/lib/drive/engineSound.js` keeps the existing lifecycle: `createEngineSound()`, `start/update/stop/dispose/duck`.
- Master × effects volume from `audioManager` still applies; the engine stays under the action SFX.
- Mobile speakers: put the audible energy in the 150–1000 Hz range; the sub is a bonus on bigger speakers.
- Web Audio only; no assets. Roughly 5 oscillators + one looped noise buffer + filters + one compressor.
- The drive passes speed, throttle and surface; add `maxSpeed` from the vehicle profile so fast and slow trucks rev proportionally.

## Approaches considered

1. **Layered synth (chosen).** Putt pulse + harmonic body + air noise + soft idle, all procedural. Fits the existing audio stack, no assets, fully tunable, friendly.
2. **Recorded loops.** Most realistic, but needs licensed assets, PWA cache/decode budget, seamless loop/pitch work, and is harder to keep gentle. Rejected for this pass.
3. **Hybrid.** Synth body plus a short recorded chug/air texture. Organic, but two systems to tune and license. Rejected as more moving parts than the tone needs.

## Design

Replace the two-oscillator voice with four layers:

1. **Putt layer.** Triangle at the fundamental `F` (idle ~55 Hz → ~120 Hz at speed), amplitude-modulated by a sine LFO at 8–15 Hz (chug rate rises with speed). A quiet sub sine at `F/2` adds weight where the device can reproduce it.
2. **Body layer.** Two saw oscillators at `1.5F` and `2F`, detuned a few cents, through a low-pass (320–1500 Hz) and a gentle peaking filter around 450–700 Hz for warmth.
3. **Air layer.** A short looped white-noise buffer through a band-pass (600–1800 Hz), quiet, opening with throttle and speed.
4. **Throttle blip.** On a fresh Go press, a short pitch/volume bump and noise breath (~120 ms), rate-limited so it cannot machine-gun.

Mapping (pure helper, unit-tested):
- `norm = clamp(|speed| / maxSpeed, 0, 1)`
- `F = 55 + norm * 60 + (throttle ? 6 : 0)`
- `chugRate = 8 + norm * 7`
- `cutoff = 320 + norm * 1180 + (surface === 'mud' ? -90 : 0)`
- `gain = idle 0.03 when started and stopped; 0.05–0.16 with speed/throttle`, ducked by actions
- Smooth all parameters with `setTargetAtTime`; a `DynamicsCompressor` on the engine master limits peaks.

Idle starts only after the first Go gesture; `stop()`/`dispose()` silence it. Reduced motion does not change audio.

## Tuning and audition

Before final wiring, a throwaway `/prototype/engine-sound` page (prototype-only, not shipped) with a speed/throttle slider and three character presets — **warm chug**, **smooth hum**, **gruff** — so the tone can be heard and picked. The winning preset becomes the constants in `engineSound.js`.

## Tests

- Unit: pure `enginePose({ speed, maxSpeed, throttle, surface })` — clamps, monotonic pitch/gain with speed, mud darkening, idle vs moving, throttle blip only on a fresh press.
- Unit: the existing action/audio validation stays green.
- E2E: the drive still boots and actions do not throw; audio itself is not asserted (headless has no output).
- Manual: phone speaker check at 390 px, master/effects sliders at 0 and max, action ducking.

## Open decisions settled by the builder

- Exact oscillator types, detune, filter Q, noise level, compressor threshold.
- The audition preset constants.
- Whether a tiny weight-based pitch offset is folded in later (not in this pass).

## Size

Small change: one module rewrite, one pure helper, one prototype audition route, unit tests.
