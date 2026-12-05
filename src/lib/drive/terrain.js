// Pure terrain sampling for the drive course. Everything is deterministic and
// expressed in world units.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = (t) => t * t * (3 - 2 * t);

// Raised sine: zero slope at both ends, so neighbouring zones meet in a
// smooth crest instead of a corner.
function arc(x, from, to, height) {
  if (x < from || x > to) return 0;
  const t = (x - from) / (to - from);
  return height * Math.sin(Math.PI * t) ** 2;
}

function bump(x, center, halfWidth, height) {
  return arc(x, center - halfWidth, center + halfWidth, height);
}

// One 4000-unit section of the course: street, hills, mud, jump, ice, whoops
// and the climb. The climb tops out at 120; repeated sections ease back down.
function segmentHeight(px) {
  let y = 0;

  // Street: one small speed bump.
  y += bump(px, 300, 40, 3);

  // Hills: three single arcs that return to zero at each boundary.
  y += arc(px, 600, 820, 35);
  y += arc(px, 820, 1040, 40);
  y += arc(px, 1040, 1300, 45);

  // Mud: a shallow dip.
  y += arc(px, 1300, 1900, -18);

  // Jump: a smooth ramp up, then one continuous curved descent instead of
  // two straight segments meeting in a sharp V.
  if (px >= 1900 && px < 2000) {
    y += 35 * smoothstep((px - 1900) / 100);
  } else if (px >= 2000 && px < 2120) {
    const t = (px - 2000) / 120;
    const h00 = 2 * t ** 3 - 3 * t ** 2 + 1;
    const h10 = t ** 3 - 2 * t ** 2 + t;
    y += 35 * h00 - 54 * h10;
  }

  // Bumpy field: whoops, faded in and out so the field starts and ends flat.
  if (px >= 2700 && px < 3100) {
    const t = (px - 2700) / 400;
    const fade = clamp(t / 0.12, 0, 1) * clamp((1 - t) / 0.12, 0, 1);
    y += 6 * Math.sin((2 * Math.PI * (px - 2700)) / 80) * smoothstep(fade);
  }

  // The long climb, then a plateau to the flag.
  if (px >= 3100) {
    const t = clamp((px - 3100) / 600, 0, 1);
    y += 120 * smoothstep(t);
  }

  return y;
}

export function heightAt(course, x) {
  if (course.flat) return 0;

  const px = clamp(x, 0, course.length);
  const segmentLength = course.segmentLength ?? course.length;
  const segments = course.segments ?? 1;
  const lap = Math.min(segments - 1, Math.floor(px / segmentLength));
  const localX = px - lap * segmentLength;
  let y = segmentHeight(localX);

  // Between laps the climb eases back down to zero, so the next section
  // starts on flat ground without a cliff. The final lap keeps its plateau
  // for the finish.
  if (segments > 1 && lap < segments - 1 && localX > 3700) {
    y = 120 * (1 - smoothstep((localX - 3700) / (segmentLength - 3700)));
  }

  return y;
}

export function slopeAt(course, x, epsilon = 1) {
  const left = clamp(x - epsilon, 0, course.length);
  const right = clamp(x + epsilon, 0, course.length);
  return (heightAt(course, right) - heightAt(course, left)) / (right - left);
}

export function surfaceAt(course, x) {
  const px = clamp(x, 0, course.length);
  for (const s of course.surfaces) {
    if (px >= s.from && px < s.to) return s.surface;
  }
  return course.surfaces[course.surfaces.length - 1]?.surface ?? 'asphalt';
}

export function progressAt(course, x) {
  return clamp(x / course.finishX, 0, 1);
}
