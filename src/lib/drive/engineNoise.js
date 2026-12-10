// Seamless noise for the engine's air layer. The tail of the generated noise
// is crossfaded into the head so the loop point has no step discontinuity.

export function makeLoopableNoise(length, fade, random = Math.random) {
  const loopLength = Math.max(2, Math.floor(length));
  const blend = Math.max(1, Math.min(loopLength, Math.floor(fade)));
  const total = loopLength + blend;
  const raw = new Float32Array(total);

  for (let i = 0; i < total; i += 1) {
    raw[i] = random() * 2 - 1;
  }
  for (let i = 0; i < blend; i += 1) {
    const t = i / blend;
    raw[i] = raw[i] * t + raw[loopLength + i] * (1 - t);
  }

  return raw.subarray(0, loopLength);
}
