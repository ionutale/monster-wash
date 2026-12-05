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

  if (state.airborne) {
    const vx = state.vx;
    const vy = state.vy - DRIVE_CONSTANTS.gravity * dt;
    let x = Math.min(state.x + vx * dt, course.length);
    let y = state.y + vy * dt;
    let finished = false;
    if (x >= course.finishX) {
      x = course.finishX;
      finished = true;
    }
    let airborne = true;
    const ground = heightAt(course, x);
    if (y <= ground) {
      y = ground;
      airborne = false;
    }
    return {
      ...state,
      x,
      y,
      vx: finished ? 0 : vx,
      vy: airborne ? vy : 0,
      airborne,
      pitch: Math.atan(slopeAt(course, x)),
      finished,
      stuckMs: 0,
      assistMs: Math.max(0, state.assistMs - dt * 1000)
    };
  }

  const surfaceKey = surfaceAt(course, state.x);
  const surface = SURFACES[surfaceKey] ?? SURFACES.asphalt;
  const slope = slopeAt(course, state.x);
  const grip = surface.grip;

  let vx = state.vx;
  let stuckMs = state.stuckMs;
  let assistMs = Math.max(0, state.assistMs - dt * 1000);

  if (input.brake) {
    // A held brake also holds against gravity; no downhill creep.
    vx = Math.max(0, vx - profile.brakeForce * grip * dt);
  } else if (input.go) {
    const drive = (profile.accel / profile.weightFactor) * grip;
    vx = Math.min(profile.maxSpeed, vx + drive * dt);
  } else if (input.auto) {
    if (vx < DRIVE_CONSTANTS.cruiseSpeed) {
      const drive = (profile.accel * 0.5 * grip) / profile.weightFactor;
      vx = Math.min(DRIVE_CONSTANTS.cruiseSpeed, vx + drive * dt);
    } else {
      vx = Math.max(DRIVE_CONSTANTS.cruiseSpeed, vx - profile.accel * 0.35 * dt);
    }
  } else {
    // Manual throttle: released pedals coast to a stop.
    vx = Math.max(0, vx - 12 * dt);
  }

  if (!input.brake) {
    // Gravity along the slope; heavier vehicles lose more uphill. The brake
    // branch skips this so a held brake cannot creep downhill.
    vx -= DRIVE_CONSTANTS.gravity * slope * 0.1 * profile.weightFactor * dt;
  }
  vx -= vx * surface.drag * dt;

  if (surfaceKey === 'mud') {
    const cap = profile.maxSpeed * (0.35 + (5 - profile.weight) * 0.03);
    vx = Math.min(vx, cap);
  }

  // Friendly push when a climb stalls the truck. Never while braking.
  if (!input.brake && (input.go || input.auto) && vx < 15 && slope > 0.03) {
    stuckMs += dt * 1000;
  } else {
    stuckMs = 0;
  }
  if (!input.brake && stuckMs >= 1500 && assistMs <= 0) {
    assistMs = 1000;
    stuckMs = 0;
  }
  if (!input.brake && assistMs > 0) {
    vx = Math.min(profile.maxSpeed, vx + 260 * dt);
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

  // The ramp lip launches the truck once it crosses the end at speed.
  const ramp = course.ramp;
  const rampEnd = ramp.x + ramp.width;
  if (!finished && ramp.height > 0 && state.x < rampEnd && x >= rampEnd && vx > 20) {
    const launch = vx * Math.sin((ramp.angle * Math.PI) / 180) * 3.2;
    return {
      ...state,
      x,
      y: heightAt(course, rampEnd),
      vx,
      vy: launch,
      airborne: true,
      pitch: 0,
      finished: false,
      stuckMs,
      assistMs
    };
  }

  const y = heightAt(course, x);
  const pitch = Math.atan(slopeAt(course, x));

  return {
    ...state,
    x,
    y,
    vx,
    vy: 0,
    airborne: false,
    pitch,
    finished,
    stuckMs,
    assistMs
  };
}
