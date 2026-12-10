// Monster Wash steps and timing. Every step is hands-on: the child picks up
// the tool, then rubs it on the truck. Work is measured in truck-widths of
// finger travel, and the idle timeout is the only no-fail fallback.

export const STEPS = Object.freeze([
  Object.freeze({
    id: 'suds', key: 'mwSuds', icon: 'suds', mode: 'soap',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 1, foam: 1
  }),
  Object.freeze({
    id: 'scrub', key: 'mwScrub', icon: 'scrub', mode: 'scrub',
    rub: 6, reducedRub: 3, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0.55, foam: 1
  }),
  Object.freeze({
    id: 'rinse', key: 'mwRinse', icon: 'rinse', mode: 'rinse',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'dry', key: 'mwDry', icon: 'dry', mode: 'dry',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  }),
  Object.freeze({
    id: 'shine', key: 'mwShine', icon: 'shine', mode: 'polish',
    rub: 5, reducedRub: 2.5, idleMs: 8000, reducedIdleMs: 4000,
    dirt: 0, foam: 0
  })
]);

export const HINT_MS = 6000;
export const HINT_REDUCED_MS = 1500;
export const RUB_HINT_MS = 2000;
export const RUB_HINT_REDUCED_MS = 600;

export function rubDistance(step, reduced = false) {
  return reduced ? step.reducedRub : step.rub;
}

export function idleTimeout(step, reduced = false) {
  return reduced ? step.reducedIdleMs : step.idleMs;
}

// Each washable vehicle brings its own painted cutout, silhouette mask, name
// and side-view wheel anchors. A new vehicle only needs art plus one entry.
const side = (id, wheels, groundOffset = 0.944) => Object.freeze({
  art: `/art/drive/${id}-side.webp`,
  wheels: Object.freeze(wheels.map((wheel) => Object.freeze(wheel))),
  groundOffset
});

export const VEHICLES = Object.freeze([
  Object.freeze({
    id: 'grumble',
    name: 'Grumble',
    label: 'Grumble the monster truck',
    art: '/art/monster-wash/truck.webp',
    mask: '/art/monster-wash/truck-mask.png',
    side: side('grumble', [{ x: 0.259, y: 0.785, size: 0.245 }, { x: 0.726, y: 0.786, size: 0.245 }]),
    action: Object.freeze({
      id: 'bounce',
      kind: 'bounce',
      label: 'Bounce the truck',
      part: null,
      socket: null,
      icon: '/art/drive/actions/grumble-icon.webp',
      pivot: { x: 0.5, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 600,
      sound: 'actionGrumble',
      effect: { kind: 'dust', anchor: { x: 0.3, y: 0.8 }, amount: 14 }
    })
  }),
  Object.freeze({
    id: 'spark',
    name: 'Spark',
    label: 'Spark the monster fire engine',
    art: '/art/monster-wash/spark.webp',
    mask: '/art/monster-wash/spark-mask.png',
    side: side('spark', [{ x: 0.28, y: 0.79, size: 0.23 }, { x: 0.743, y: 0.791, size: 0.23 }]),
    action: Object.freeze({
      id: 'ladder',
      kind: 'raise',
      label: 'Raise the ladder',
      part: '/art/drive/actions/spark-part.webp',
      socket: '/art/drive/actions/spark-socket.webp',
      icon: '/art/drive/actions/spark-icon.webp',
      pivot: { x: 0.06, y: 0.1 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -15 },
      duration: 800,
      sound: 'actionSpark',
      effect: { kind: 'water', anchor: { x: 0.55, y: 0.12 }, amount: 8, continuous: true, dir: 1 }
    })
  }),
  Object.freeze({
    id: 'siren',
    name: 'Siren',
    label: 'Siren the monster police car',
    art: '/art/monster-wash/siren.webp',
    mask: '/art/monster-wash/siren-mask.png',
    side: side('siren', [{ x: 0.218, y: 0.834, size: 0.22 }, { x: 0.789, y: 0.835, size: 0.22 }]),
    action: Object.freeze({
      id: 'light-bar',
      kind: 'lights',
      label: 'Flash the light bar',
      part: null,
      socket: null,
      icon: '/art/drive/actions/siren-icon.webp',
      pivot: { x: 0.5, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 500,
      sound: 'actionSiren',
      effect: { kind: 'lights', anchors: [{ x: 0.47, y: 0.2 }], flash: true }
    })
  }),
  Object.freeze({
    id: 'bumble',
    name: 'Bumble',
    label: 'Bumble the monster city bus',
    art: '/art/monster-wash/bumble.webp',
    mask: '/art/monster-wash/bumble-mask.png',
    side: side('bumble', [{ x: 0.212, y: 0.86, size: 0.185 }, { x: 0.765, y: 0.861, size: 0.185 }]),
    action: Object.freeze({
      id: 'door',
      kind: 'open',
      label: 'Open the door',
      part: '/art/drive/actions/bumble-part.webp',
      socket: '/art/drive/actions/bumble-socket.webp',
      icon: '/art/drive/actions/bumble-icon.webp',
      pivot: { x: 0.62, y: 0.3 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: -0.05, dy: 0, angle: 0 },
      duration: 700,
      sound: 'actionBumble',
      effect: { kind: 'interior', anchors: [{ x: 0.69, y: 0.38 }] },
      body: 'kneel'
    })
  }),
  Object.freeze({
    id: 'scoop',
    name: 'Scoop',
    label: 'Scoop the monster ice cream truck',
    art: '/art/monster-wash/scoop.webp',
    mask: '/art/monster-wash/scoop-mask.png',
    side: side('scoop', [{ x: 0.304, y: 0.83, size: 0.185 }, { x: 0.725, y: 0.83, size: 0.185 }]),
    action: Object.freeze({
      id: 'serve-window',
      kind: 'open',
      label: 'Open the serving window',
      part: '/art/drive/actions/scoop-window.webp',
      socket: '/art/drive/actions/scoop-socket.webp',
      icon: '/art/drive/actions/scoop-window-icon.webp',
      pivot: { x: 0.4, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: -0.07, angle: 0 },
      duration: 700,
      sound: 'actionScoop',
      effect: { kind: 'sparkle', anchor: { x: 0.4, y: 0.47 }, amount: 14 },
      clip: { x: 0.25, y: 0.4125, w: 0.3, h: 0.15 }
    })
  }),
  Object.freeze({
    id: 'patch',
    name: 'Patch',
    label: 'Patch the monster ambulance',
    art: '/art/monster-wash/patch.webp',
    mask: '/art/monster-wash/patch-mask.png',
    side: side('patch', [{ x: 0.232, y: 0.832, size: 0.205 }, { x: 0.777, y: 0.83, size: 0.205 }]),
    action: Object.freeze({
      id: 'side-door',
      kind: 'open',
      label: 'Open the side door',
      part: '/art/drive/actions/patch-part.webp',
      socket: '/art/drive/actions/patch-socket.webp',
      icon: '/art/drive/actions/patch-icon.webp',
      pivot: { x: 0.52, y: 0.3 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: -0.05, dy: 0, angle: 0 },
      duration: 700,
      sound: 'actionPatch',
      effect: { kind: 'lights', anchors: [{ x: 0.78, y: 0.08 }] }
    })
  }),
  Object.freeze({
    id: 'sarge',
    name: 'Sarge',
    label: 'Sarge the monster army truck',
    art: '/art/monster-wash/sarge.webp',
    mask: '/art/monster-wash/sarge-mask.png',
    side: side('sarge', [{ x: 0.227, y: 0.813, size: 0.21 }, { x: 0.753, y: 0.813, size: 0.21 }]),
    action: Object.freeze({
      id: 'puff',
      kind: 'puff',
      label: 'Puff the stack',
      part: null,
      socket: null,
      icon: '/art/drive/actions/sarge-icon.webp',
      pivot: { x: 0.5, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 700,
      sound: 'actionSarge',
      effect: { kind: 'smoke', anchor: { x: 0.82, y: 0.3 }, amount: 14 }
    })
  }),
  Object.freeze({
    id: 'rubble',
    name: 'Rubble',
    label: 'Rubble the monster dump truck',
    art: '/art/monster-wash/rubble.webp',
    mask: '/art/monster-wash/rubble-mask.png',
    side: side('rubble', [{ x: 0.253, y: 0.802, size: 0.23 }, { x: 0.759, y: 0.805, size: 0.23 }]),
    action: Object.freeze({
      id: 'bed',
      kind: 'tip',
      label: 'Tip the bed',
      part: '/art/drive/actions/rubble-part.webp',
      socket: '/art/drive/actions/rubble-socket.webp',
      icon: '/art/drive/actions/rubble-icon.webp',
      pivot: { x: 0.05, y: 0.53 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -30 },
      nudge: true,
      duration: 800,
      sound: 'actionRubble',
      effect: { kind: 'gravel', anchor: { x: 0.3, y: 0.55 }, amount: 18 }
    })
  }),
  Object.freeze({
    id: 'taxi',
    name: 'Cabby',
    label: 'Cabby the monster taxi',
    art: '/art/monster-wash/taxi.webp',
    mask: '/art/monster-wash/taxi-mask.png',
    side: side('taxi', [{ x: 0.226, y: 0.749, size: 0.21 }, { x: 0.777, y: 0.754, size: 0.21 }]),
    action: Object.freeze({
      id: 'roof-sign',
      kind: 'lights',
      label: 'Light the roof sign',
      part: null,
      socket: null,
      icon: '/art/drive/actions/taxi-icon.webp',
      pivot: { x: 0.5, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 500,
      sound: 'actionCabby',
      effect: { kind: 'lights', anchors: [{ x: 0.5, y: 0.08 }], tint: 'amber' }
    })
  }),
  Object.freeze({
    id: 'rumble',
    name: 'Rumble',
    label: 'Rumble the monster bus',
    art: '/art/monster-wash/rumble.webp',
    mask: '/art/monster-wash/rumble-mask.png',
    side: side('rumble', [{ x: 0.227, y: 0.724, size: 0.25 }, { x: 0.796, y: 0.729, size: 0.25 }]),
    action: Object.freeze({
      id: 'stop-sign',
      kind: 'swing',
      label: 'Extend the stop sign',
      part: '/art/drive/actions/rumble-part.webp',
      socket: '/art/drive/actions/rumble-socket.webp',
      icon: '/art/drive/actions/rumble-icon.webp',
      pivot: { x: 0.12, y: 0.42 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0.06, dy: 0, angle: 0 },
      duration: 350,
      sound: 'actionRumble',
      effect: { kind: 'lights', anchors: [{ x: 0.12, y: 0.5 }] }
    })
  }),
  Object.freeze({
    id: 'splash',
    name: 'Splash',
    label: 'Splash the monster tanker truck',
    art: '/art/monster-wash/splash.webp',
    mask: '/art/monster-wash/splash-mask.png',
    side: side('splash', [{ x: 0.233, y: 0.69, size: 0.26 }, { x: 0.795, y: 0.69, size: 0.26 }]),
    action: Object.freeze({
      id: 'spray',
      kind: 'spray',
      label: 'Spray the water',
      part: null,
      socket: null,
      icon: '/art/drive/actions/splash-icon.webp',
      pivot: { x: 0.5, y: 0.5 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 800,
      sound: 'actionSplash',
      effect: { kind: 'water', anchor: { x: 0.05, y: 0.35 }, amount: 8, continuous: true, dir: -1 }
    })
  }),
  Object.freeze({
    id: 'munch',
    name: 'Munch',
    label: 'Munch the monster garbage truck',
    art: '/art/monster-wash/munch.webp',
    mask: '/art/monster-wash/munch-mask.png',
    side: side('munch', [{ x: 0.264, y: 0.732, size: 0.27 }, { x: 0.748, y: 0.72, size: 0.27 }]),
    action: Object.freeze({
      id: 'dump-body',
      kind: 'tip',
      label: 'Dump the body',
      part: '/art/drive/actions/munch-part.webp',
      socket: '/art/drive/actions/munch-socket.webp',
      icon: '/art/drive/actions/munch-icon.webp',
      pivot: { x: 0.05, y: 0.55 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -20 },
      nudge: true,
      duration: 800,
      sound: 'actionMunch',
      effect: { kind: 'trash', anchor: { x: 0.25, y: 0.55 }, amount: 16 }
    })
  }),
  Object.freeze({
    id: 'swirl',
    name: 'Swirl',
    label: 'Swirl the monster cement mixer',
    art: '/art/monster-wash/swirl.webp',
    mask: '/art/monster-wash/swirl-mask.png',
    side: side('swirl', [{ x: 0.225, y: 0.75, size: 0.28 }, { x: 0.768, y: 0.75, size: 0.28 }]),
    action: Object.freeze({
      id: 'drum',
      kind: 'spin',
      roll: true,
      label: 'Spin the drum',
      part: '/art/drive/actions/swirl-part.webp',
      socket: '/art/drive/actions/swirl-socket.webp',
      icon: '/art/drive/actions/swirl-icon.webp',
      pivot: { x: 0.35, y: 0.36 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 0 },
      duration: 900,
      sound: 'actionSwirl',
      effect: null
    })
  }),
  Object.freeze({
    id: 'hook',
    name: 'Hook',
    label: 'Hook the monster tow truck',
    art: '/art/monster-wash/hook.webp',
    mask: '/art/monster-wash/hook-mask.png',
    side: side('hook', [{ x: 0.255, y: 0.75, size: 0.27 }, { x: 0.766, y: 0.75, size: 0.27 }]),
    action: Object.freeze({
      id: 'hook-swing',
      kind: 'swing',
      label: 'Swing the hook',
      part: '/art/drive/actions/hook-hook.webp',
      socket: '/art/drive/actions/hook-socket.webp',
      icon: '/art/drive/actions/hook-icon.webp',
      pivot: { x: 0.8333, y: 0.1 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: 18 },
      duration: 700,
      sound: 'actionHook',
      effect: null
    })
  }),
  Object.freeze({
    id: 'clover',
    name: 'Clover',
    label: 'Clover the monster farm tractor',
    art: '/art/monster-wash/clover.webp',
    mask: '/art/monster-wash/clover-mask.png',
    side: side('clover', [{ x: 0.758, y: 0.75, size: 0.28 }, { x: 0.251, y: 0.75, size: 0.28 }]),
    action: Object.freeze({
      id: 'hood',
      kind: 'open',
      label: 'Open the hood',
      part: '/art/drive/actions/clover-hood.webp',
      socket: '/art/drive/actions/clover-engine.webp',
      icon: '/art/drive/actions/clover-hood-icon.webp',
      pivot: { x: 0.5833, y: 0.35 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -35 },
      duration: 700,
      sound: 'actionClover',
      effect: { kind: 'smoke', anchor: { x: 0.74, y: 0.35 }, amount: 14 }
    })
  }),
  Object.freeze({
    id: 'flurry',
    name: 'Flurry',
    label: 'Flurry the monster snow plow',
    art: '/art/monster-wash/flurry.webp',
    mask: '/art/monster-wash/flurry-mask.png',
    side: side('flurry', [{ x: 0.233, y: 0.75, size: 0.27 }, { x: 0.677, y: 0.75, size: 0.27 }]),
    action: Object.freeze({
      id: 'plow',
      kind: 'raise',
      label: 'Lift the plow',
      part: '/art/drive/actions/flurry-part.webp',
      socket: '/art/drive/actions/flurry-socket.webp',
      icon: '/art/drive/actions/flurry-icon.webp',
      pivot: { x: 0.78, y: 0.55 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -15 },
      duration: 600,
      sound: 'actionFlurry',
      effect: { kind: 'snow', anchor: { x: 0.88, y: 0.7 }, amount: 14 }
    })
  }),
  Object.freeze({
    id: 'doze',
    name: 'Doze',
    label: 'Doze the monster bulldozer',
    art: '/art/monster-wash/doze.webp',
    mask: '/art/monster-wash/doze-mask.png',
    side: side(
      'doze',
      [{ x: 0.684, y: 0.681, size: 0.228 }, { x: 0.31, y: 0.694, size: 0.222 }],
      0.86
    ),
    action: Object.freeze({
      id: 'blade',
      kind: 'raise',
      label: 'Scoop and dump',
      part: '/art/drive/actions/doze-part.webp',
      clamp: '/art/drive/actions/doze-clamp.webp',
      socket: '/art/drive/actions/doze-socket.webp',
      icon: '/art/drive/actions/doze-icon.webp',
      pivot: { x: 0.8, y: 0.61 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: -0.033, angle: 16 },
      keys: [
        { at: 0, dx: 0, dy: 0, angle: 0 },
        { at: 0.16, dx: 0, dy: 0.013, angle: 4 },
        { at: 0.4, dx: 0, dy: -0.033, angle: 0 },
        { at: 0.6, dx: 0, dy: -0.033, angle: 0 },
        { at: 0.74, dx: 0, dy: -0.033, angle: 18 },
        { at: 1, dx: 0, dy: -0.033, angle: 16 }
      ],
      duration: 1200,
      sound: 'actionDoze',
      effect: { kind: 'dust', anchor: { x: 0.95, y: 0.7 }, amount: 16 }
    })
  }),
  Object.freeze({
    id: 'roam',
    name: 'Roam',
    label: 'Roam the monster camper van',
    art: '/art/monster-wash/roam.webp',
    mask: '/art/monster-wash/roam-mask.png',
    side: side('roam', [{ x: 0.25, y: 0.822, size: 0.204 }, { x: 0.746, y: 0.823, size: 0.196 }]),
    action: Object.freeze({
      id: 'pop-top',
      kind: 'raise',
      label: 'Raise the pop-top',
      part: '/art/drive/actions/roam-part.webp',
      socket: '/art/drive/actions/roam-socket.webp',
      icon: '/art/drive/actions/roam-icon.webp',
      pivot: { x: 0.5, y: 0.13 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: -0.1, angle: 0 },
      duration: 700,
      sound: 'actionRoam',
      effect: { kind: 'interior', anchors: [{ x: 0.5, y: 0.28 }] }
    })
  }),
  Object.freeze({
    id: 'lift',
    name: 'Lift',
    label: 'Lift the monster forklift',
    art: '/art/monster-wash/lift.webp',
    mask: '/art/monster-wash/lift-mask.png',
    side: side('lift', [{ x: 0.213, y: 0.778, size: 0.258 }, { x: 0.684, y: 0.779, size: 0.258 }]),
    action: Object.freeze({
      id: 'forks',
      kind: 'raise',
      label: 'Raise the forks',
      part: '/art/drive/actions/lift-part.webp',
      socket: '/art/drive/actions/lift-socket.webp',
      icon: '/art/drive/actions/lift-icon.webp',
      pivot: { x: 0.75, y: 0.68 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: -0.18, angle: 0 },
      duration: 700,
      sound: 'actionLift',
      effect: null
    })
  }),
  Object.freeze({
    id: 'gulp',
    name: 'Gulp',
    label: 'Gulp the monster leaf vacuum',
    art: '/art/monster-wash/gulp.webp',
    mask: '/art/monster-wash/gulp-mask.png',
    side: side(
      'gulp',
      [{ x: 0.255, y: 0.708, size: 0.25 }, { x: 0.745, y: 0.708, size: 0.25 }],
      0.895
    ),
    action: Object.freeze({
      id: 'hose',
      kind: 'spray',
      label: 'Suck the leaves',
      part: '/art/drive/actions/gulp-part.webp',
      socket: '/art/drive/actions/gulp-socket.webp',
      icon: '/art/drive/actions/gulp-icon.webp',
      pivot: { x: 0.36, y: 0.22 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -15 },
      duration: 800,
      sound: 'actionGulp',
      effect: { kind: 'leaf', anchor: { x: 0.04, y: 0.45 }, amount: 10, continuous: true }
    })
  }),
  Object.freeze({
    id: 'rev',
    name: 'Rev',
    label: 'Rev the monster race car',
    art: '/art/monster-wash/rev.webp',
    mask: '/art/monster-wash/rev-mask.png',
    side: side(
      'rev',
      [{ x: 0.232, y: 0.614, size: 0.238 }, { x: 0.792, y: 0.624, size: 0.24 }],
      0.808
    ),
    action: Object.freeze({
      id: 'wing',
      kind: 'tilt',
      label: 'Tilt the wing',
      part: '/art/drive/actions/rev-part.webp',
      socket: '/art/drive/actions/rev-socket.webp',
      icon: '/art/drive/actions/rev-icon.webp',
      pivot: { x: 0.13, y: 0.18 },
      rest: { dx: 0, dy: 0, angle: 0 },
      active: { dx: 0, dy: 0, angle: -15 },
      duration: 600,
      sound: 'actionRev',
      effect: { kind: 'flame', anchor: { x: 0.08, y: 0.5 }, amount: 8, continuous: true, dir: -1 }
    })
  })
]);

export function vehicleById(id) {
  return VEHICLES.find((vehicle) => vehicle.id === id) ?? null;
}

const STANDARD_BUDGET = Object.freeze({ foam: 60, water: 80, sparkle: 50, mud: 24 });
const YOUNG_SCALE = 0.6;

// Age 2 gets a quieter field; everyone else gets the full cap. The scenes
// themselves decide how many particles each burst emits.
export function particleBudget(ageLevel) {
  if (ageLevel <= 2) {
    return {
      foam: Math.round(STANDARD_BUDGET.foam * YOUNG_SCALE),
      water: Math.round(STANDARD_BUDGET.water * YOUNG_SCALE),
      sparkle: Math.round(STANDARD_BUDGET.sparkle * YOUNG_SCALE),
      mud: Math.round(STANDARD_BUDGET.mud * YOUNG_SCALE)
    };
  }
  return { ...STANDARD_BUDGET };
}
