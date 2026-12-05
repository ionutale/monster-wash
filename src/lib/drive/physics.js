// Pure drive simulation. The scene owns rendering; this module owns motion.
// World units, y up, one fixed step at a time.

import { DRIVE_CONSTANTS } from './stats.js';
import { SURFACES } from './course.js';
import { heightAt, slopeAt, surfaceAt } from './terrain.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createDriveState(course, profile) {
  return {
    x: 0,
    y: heightAt(course, 0),
    vx: 0,
    vy: 0,
    airborne: false,
    pitch: 0,
    finished: false,
    stuckMs: 0,
    assistMs: 0,
    profileId: profile.id
  };
}

export function stepDrive(state, input, dt, course, profile) {
  if (state.finished) {
    return { ...state, vx: 0 };
  }

  const surfaceKey = surfaceAt(course, state.x);
  const surface = SURFACES[surfaceKey] ?? SURFACES.asphalt;
  const slope = slopeAt(course, state.x);
  const grip = surface.grip;

  let vx = state.vx;
  let stuckMs = state.stuckMs;
  let assistMs = Math.max(0, state.assistMs - dt * 1000);

  if (input.brake) {
    vx = Math.max(0, vx - profile.brakeForce * grip * dt);
  } else if (input.go) {
    const drive = (profile.accel / profile.weightFactor) * grip;
    vx = Math.min(profile.maxSpeed, vx + drive * dt);
  } else if (vx < DRIVE_CONSTANTS.cruiseSpeed) {
    const drive = (profile.accel * 0.5 * grip) / profile.weightFactor;
    vx = Math.min(DRIVE_CONSTANTS.cruiseSpeed, vx + drive * dt);
  } else {
    vx = Math.max(DRIVE_CONSTANTS.cruiseSpeed, vx - profile.accel * 0.35 * dt);
  }

  // Gravity along the slope; heavier vehicles lose more uphill.
  vx -= DRIVE_CONSTANTS.gravity * slope * 0.35 * profile.weightFactor * dt;
  vx -= vx * surface.drag * dt;

  if (surfaceKey === 'mud') {
    const cap = profile.maxSpeed * (0.35 + (5 - profile.weight) * 0.03);
    vx = Math.min(vx, cap);
  }

  // Friendly push when a climb stalls the truck. Never while braking.
  if (!input.brake && vx < 15 && slope > 0.15) {
    stuckMs += dt * 1000;
  } else {
    stuckMs = 0;
  }
  if (!input.brake && stuckMs >= 1500 && assistMs <= 0) {
    assistMs = 1000;
  }
  if (!input.brake && assistMs > 0) {
    vx = Math.min(profile.maxSpeed, vx + 180 * dt);
    assistMs -= dt * 1000;
  }

  vx = clamp(vx, 0, profile.maxSpeed);

  let x = Math.min(state.x + vx * dt, course.length);
  let finished = false;
  if (x >= course.finishX) {
    x = course.finishX;
    finished = true;
    vx = 0;
  }

  const y = heightAt(course, x);
  const pitch = Math.atan(slopeAt(course, x));

  return {
    ...state,
    x,
    y,
    vx,
    pitch,
    finished,
    stuckMs,
    assistMs
  };
}
