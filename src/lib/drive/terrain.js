// Pure terrain sampling for the drive course. Everything is deterministic and
// expressed in world units.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = (t) => t * t * (3 - 2 * t);

function arc(x, from, to, height) {
  if (x < from || x > to) return 0;
  return height * Math.sin(Math.PI * ((x - from) / (to - from)));
}

function bump(x, center, halfWidth, height) {
  if (x < center - halfWidth || x > center + halfWidth) return 0;
  return height * Math.sin(Math.PI * ((x - (center - halfWidth)) / (2 * halfWidth)));
}

export function heightAt(course, x) {
  if (course.flat) return 0;

  const px = clamp(x, 0, course.length);
  let y = 0;

  // Street: one small speed bump.
  y += bump(px, 300, 40, 3);

  // Hills: three single arcs that return to zero at each boundary.
  y += arc(px, 600, 820, 35);
  y += arc(px, 820, 1040, 40);
  y += arc(px, 1040, 1300, 45);

  // Mud: a shallow dip.
  y += arc(px, 1300, 1900, -18);

  // Jump: a long ramp, then a creek dip, then the far bank.
  if (px >= 1900 && px < 2000) {
    y += 35 * smoothstep((px - 1900) / 100);
  } else if (px >= 2000 && px < 2100) {
    y += 35 + (-45 * ((px - 2000) / 100));
  } else if (px >= 2100 && px < 2120) {
    y += -10 + (10 * ((px - 2100) / 20));
  }

  // Bumpy field: whoops, zero at both ends.
  if (px >= 2700 && px < 3100) {
    y += 6 * Math.sin((2 * Math.PI * (px - 2700)) / 80);
  }

  // The long climb, then a plateau to the flag.
  if (px >= 3100) {
    const t = clamp((px - 3100) / 600, 0, 1);
    y += 120 * smoothstep(t);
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
