// Real 2D drive simulation on Planck.js. The chassis and every wheel are
// rigid bodies; each wheel hangs from a WheelJoint whose motor is the throttle
// and whose brake is the pedal. Art units are the course's world units; the
// solver works in metres (one art unit = 2 cm).

import { World, Vec2, Chain, Circle, Box, WheelJoint } from 'planck';
import { DRIVE_CONSTANTS } from './stats.js';
import { SURFACES } from './course.js';
import { heightAt, slopeAt, surfaceAt } from './terrain.js';

const M = 0.02;
const ART_W = 340;
const ART_H = ART_W * (800 / 1200);
// A long, low body can catch its belly on a hill crest even when both wheels
// are on the ground. Keep a minimum collision clearance without moving the art.
const MIN_BELLY_CLEARANCE = 0.7;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function buildTerrain(world, course) {
  // Sample coarsely enough to keep the chain cheap, finely enough that the
  // rounded tyres never catch on a sampled corner.
  const step = 5;
  let run = [];
  let runSurface = null;

  const flush = () => {
    if (run.length > 1) {
      const body = world.createBody({ type: 'static' });
      const surface = SURFACES[runSurface] ?? SURFACES.asphalt;
      body.createFixture({
        shape: new Chain(run),
        friction: surface.grip,
        restitution: 0
      });
    }
    run = [];
  };

  for (let x = -300; x <= course.length + 600; x += step) {
    const key = surfaceAt(course, x);
    if (key !== runSurface) {
      const last = run[run.length - 1];
      flush();
      runSurface = key;
      if (last) run.push(last);
    }
    run.push(new Vec2(x * M, heightAt(course, x) * M));
  }
  flush();
}

function chassisGeometry(vehicle) {
  const wheels = vehicle.side.wheels.map((wheel) => {
    const local = new Vec2((wheel.x - 0.5) * ART_W * M, (0.5 - wheel.y) * ART_H * M);
    return {
      local,
      radius: (wheel.size * ART_W * M) / 2
    };
  });
  const restHeight = wheels.reduce(
    (tallest, wheel) => Math.max(tallest, wheel.radius - wheel.local.y),
    0
  );
  return { wheels, restHeight };
}

export function createDriveSim(course, profile, vehicle, startX = 0) {
  const world = new World({ gravity: { x: 0, y: -9.8 } });
  buildTerrain(world, course);

  const { wheels: wheelDefs, restHeight } = chassisGeometry(vehicle);
  const groundY = heightAt(course, startX) * M;

  const chassis = world.createBody({
    type: 'dynamic',
    position: new Vec2(startX * M, groundY + restHeight + 0.04),
    linearDamping: 0.02,
    angularDamping: 0.35
  });
  const bellyLift = Math.max(0, MIN_BELLY_CLEARANCE - (restHeight - 1.0));
  chassis.createFixture({
    shape: new Box(2.7, 1.0, new Vec2(0, bellyLift), 0),
    density: 26 + profile.weight * 4,
    friction: 0.25
  });

  const wheels = wheelDefs.map((def) => {
    const body = world.createBody({
      type: 'dynamic',
      position: new Vec2(
        startX * M + def.local.x,
        groundY + restHeight + 0.04 + def.local.y
      ),
      linearDamping: 0.02,
      angularDamping: 0.02
    });
    body.createFixture({
      shape: new Circle(def.radius),
      density: 16,
      friction: 1.25,
      restitution: 0.02
    });
    const joint = world.createJoint(
      new WheelJoint(
        {
          motorSpeed: 0,
          maxMotorTorque: 0,
          enableMotor: false,
          frequencyHz: 4.2,
          dampingRatio: 0.7
        },
        chassis,
        body,
        body.getPosition(),
        new Vec2(0, 1)
      )
    );
    return { body, joint, radius: def.radius, local: def.local };
  });

  const goTorque = ((1100 + profile.weightFactor * 700) * 2 * profile.weightFactor) / wheels.length;
  const brakeTorque = (profile.brakeForce * 7 * 2) / wheels.length;

  let finished = false;
  let airborne = false;
  let assistMs = 0;
  let stuckMs = 0;

  function applyMotor(input, dt) {
    const x = chassis.getPosition().x / M;
    const surface = surfaceAt(course, x);
    const speed = chassis.getLinearVelocity().x / M;
    const mudCap = profile.maxSpeed * (0.4 + (5 - profile.weight) * 0.03);

    let targetSpeed = 0;
    let torque = 0;
    let enabled = false;

    if (finished) {
      enabled = true;
      torque = brakeTorque;
    } else if (input.brake) {
      enabled = true;
      torque = brakeTorque;
    } else if (input.go) {
      enabled = true;
      targetSpeed = surface === 'mud' ? Math.min(profile.maxSpeed, mudCap) : profile.maxSpeed;
      torque = goTorque;
    } else {
      // No pedal: engine braking brings the truck gently to a stop. It never
      // accelerates on its own.
      enabled = true;
      targetSpeed = 0;
      torque = brakeTorque * 0.12;
    }

    for (const wheel of wheels) {
      if (!enabled) {
        wheel.joint.enableMotor(false);
        continue;
      }
      wheel.joint.enableMotor(true);
      wheel.joint.setMotorSpeed(-(targetSpeed * M) / wheel.radius);
      wheel.joint.setMaxMotorTorque(torque);
    }

    // Mud drag: the speed cap sets the pace, this makes the bog feel heavy.
    if (surface === 'mud' && speed > 20) {
      chassis.applyForceToCenter(new Vec2(-speed * M * chassis.getMass() * 0.9, 0), true);
    }

    // A held brake also damps the chassis so the suspension cannot rock the
    // truck forwards and back while the wheels are locked. With no input, a
    // lighter coast drag slows the truck down to a stop.
    if (input.brake || finished) {
      const velocity = chassis.getLinearVelocity();
      const force = clamp(-velocity.x * chassis.getMass() * 30, -12000, 12000);
      chassis.applyForceToCenter(new Vec2(force, 0), true);
    } else if (!input.go && !airborne) {
      const velocity = chassis.getLinearVelocity();
      const force = clamp(-velocity.x * chassis.getMass() * 2.2, -5000, 5000);
      chassis.applyForceToCenter(new Vec2(force, 0), true);
    }

    if (input.brake || finished) return;
    if (!input.go) {
      stuckMs = 0;
      assistMs = 0;
      return;
    }

    // Friendly push when a climb stalls the truck.
    const slope = slopeAt(course, x);
    if (input.go && speed < 15 && slope > 0.03) {
      stuckMs += dt;
    } else {
      stuckMs = 0;
    }
    if (stuckMs >= 1.5 && assistMs <= 0) {
      assistMs = 1;
      stuckMs = 0;
    }
    if (assistMs > 0) {
      assistMs -= dt;
      chassis.applyForceToCenter(new Vec2(2600, 0), true);
    }
  }

  function updateAirborne() {
    airborne = wheels.every((wheel) => {
      const pos = wheel.body.getPosition();
      const ground = heightAt(course, pos.x / M) * M;
      return pos.y - wheel.radius > ground + 0.06;
    });
  }

  function step(input, dt) {
    applyMotor(input, dt);

    // No rollovers: past a generous lean, ease the body upright. Normal hill
    // tilt is untouched.
    const angle = chassis.getAngle();
    if (!airborne && Math.abs(angle) > 0.55) {
      const av = chassis.getAngularVelocity();
      chassis.applyTorque(
        -Math.sign(angle) * (Math.abs(angle) - 0.55) * 5000 - av * 250,
        true
      );
    }

    world.step(dt, 8, 3);
    updateAirborne();

    // Hold absolutely still once the brake has done its work, so a parked
    // truck cannot creep down a hill.
    if (input.brake || finished || (!input.go && !airborne)) {
      const velocity = chassis.getLinearVelocity();
      if (Math.abs(velocity.x) < 0.08) {
        chassis.setLinearVelocity(new Vec2(0, velocity.y));
        for (const wheel of wheels) wheel.body.setAngularVelocity(0);
      }
    }

    const x = chassis.getPosition().x / M;
    if (!finished && x >= course.finishX) {
      finished = true;
    }
  }

  function state() {
    const position = chassis.getPosition();
    const velocity = chassis.getLinearVelocity();
    return {
      x: position.x / M,
      y: position.y / M,
      vx: velocity.x / M,
      vy: velocity.y / M,
      pitch: chassis.getAngle(),
      airborne,
      finished
    };
  }

  function wheelPose() {
    const chassisPos = chassis.getPosition();
    const angle = chassis.getAngle();
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return wheels.map((wheel) => {
      const pos = wheel.body.getPosition();
      const wx = pos.x - chassisPos.x;
      const wy = pos.y - chassisPos.y;
      // Wheel offsets in the chassis frame: the DOM layer is rotated with the
      // body, so world offsets would apply the pitch twice.
      return {
        dx: (wx * cos + wy * sin) / M,
        dy: (-wx * sin + wy * cos) / M,
        angle: wheel.body.getAngle(),
        omega: wheel.body.getAngularVelocity()
      };
    });
  }

  return { world, chassis, wheels, step, state, wheelPose };
}

export { M as METRES_PER_ART_UNIT };
