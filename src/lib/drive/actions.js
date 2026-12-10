// Pure model for the drive signature actions. The vehicle registry owns the
// data; this module validates it and turns a 0..1 progress into a pose.

export const EFFECT_KINDS = Object.freeze([
  'dust', 'smoke', 'water', 'flame', 'sparkle', 'leaf',
  'gravel', 'trash', 'snow', 'lights', 'interior'
]);

export const ACTION_KINDS = Object.freeze([
  'raise', 'tip', 'spin', 'swing', 'open',
  'lights', 'spray', 'puff', 'bounce', 'tilt'
]);

const RIGGED_KINDS = new Set(['raise', 'tip', 'spin', 'swing', 'open', 'tilt']);
const REQUIRED_EFFECT_KINDS = new Set(['lights', 'spray', 'puff']);

const isString = (value) => typeof value === 'string' && value.length > 0;

const isPose = (pose) =>
  pose &&
  Number.isFinite(pose.dx) &&
  Number.isFinite(pose.dy) &&
  Number.isFinite(pose.angle);

export function validateAction(action) {
  if (!action || typeof action !== 'object') return ['action'];

  const errors = [];
  if (!isString(action.id)) errors.push('id');
  if (!ACTION_KINDS.includes(action.kind)) errors.push('kind');
  if (!isString(action.label)) errors.push('label');
  if (!isString(action.sound)) errors.push('sound');

  const pivot = action.pivot;
  if (
    !pivot ||
    !Number.isFinite(pivot.x) ||
    !Number.isFinite(pivot.y) ||
    pivot.x < 0 ||
    pivot.x > 1 ||
    pivot.y < 0 ||
    pivot.y > 1
  ) {
    errors.push('pivot');
  }

  if (!isPose(action.rest)) errors.push('rest');
  if (!isPose(action.active)) errors.push('active');

  if (action.keys !== undefined) {
    if (!Array.isArray(action.keys) || action.keys.length < 2) {
      errors.push('keys');
    } else {
      let previous = -1;
      for (const key of action.keys) {
        if (
          !key ||
          !Number.isFinite(key.at) ||
          key.at < 0 ||
          key.at > 1 ||
          key.at < previous ||
          !isPose(key)
        ) {
          errors.push('keys');
          break;
        }
        previous = key.at;
      }
    }
  }

  if (
    !Number.isFinite(action.duration) ||
    action.duration < 200 ||
    action.duration > 1500
  ) {
    errors.push('duration');
  }

  if (!isString(action.icon)) errors.push('icon');

  if (RIGGED_KINDS.has(action.kind)) {
    if (!isString(action.part)) errors.push('part');
    if (!isString(action.socket)) errors.push('socket');
  }

  if (action.effect) {
    if (!EFFECT_KINDS.includes(action.effect.kind)) errors.push('effect.kind');
    if (
      (action.effect.kind === 'lights' || action.effect.kind === 'interior') &&
      (!Array.isArray(action.effect.anchors) || action.effect.anchors.length === 0)
    ) {
      errors.push('effect.anchors');
    }
  }
  if (REQUIRED_EFFECT_KINDS.has(action.kind) && (!action.effect || typeof action.effect !== 'object')) {
    errors.push('effect');
  }

  return errors;
}

export function easeInOut(t) {
  const x = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  return x * x * (3 - 2 * x);
}

export function poseAt(action, progress) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const keys = action?.keys;

  if (Array.isArray(keys) && keys.length >= 2) {
    let index = 0;
    while (index < keys.length - 1 && p > keys[index + 1].at) index += 1;
    const from = keys[index];
    const to = keys[Math.min(index + 1, keys.length - 1)];
    const span = Math.max(0.0001, to.at - from.at);
    const t = easeInOut(Math.min(1, Math.max(0, (p - from.at) / span)));

    return {
      dx: from.dx + (to.dx - from.dx) * t,
      dy: from.dy + (to.dy - from.dy) * t,
      angle: from.angle + (to.angle - from.angle) * t
    };
  }

  const rest = action?.rest ?? { dx: 0, dy: 0, angle: 0 };
  const active = action?.active ?? rest;
  const t = easeInOut(p);

  return {
    dx: rest.dx + (active.dx - rest.dx) * t,
    dy: rest.dy + (active.dy - rest.dy) * t,
    angle: rest.angle + (active.angle - rest.angle) * t
  };
}

export function isSpin(action) {
  return action?.kind === 'spin';
}
