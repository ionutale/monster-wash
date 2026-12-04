// A tiny alpha grid sampled from the truck silhouette. Pointer moves are
// normalised to 0..1, so one grid works at every stage size; the scene only
// rebuilds it when the mask image changes.

export function maskGridFromAlpha(rgba, cols = 48, rows = 32, threshold = 128) {
  const width = Number.isFinite(cols) ? Math.max(0, Math.floor(cols)) : 0;
  const height = Number.isFinite(rows) ? Math.max(0, Math.floor(rows)) : 0;
  const cells = new Uint8Array(width * height);
  const cut = Number.isFinite(threshold) ? threshold : 128;
  const expected = width * height * 4;

  if (!rgba || width === 0 || height === 0 || rgba.length < expected) {
    return { cols: width, rows: height, cells, count: 0 };
  }

  let count = 0;
  for (let i = 0; i < width * height; i += 1) {
    if (rgba[i * 4 + 3] >= cut) {
      cells[i] = 1;
      count += 1;
    }
  }

  return { cols: width, rows: height, cells, count };
}

export function isOnMask(grid, u, v) {
  // No usable silhouette (mask still loading, failed, or empty art): treat the
  // whole rectangle as workable so the game never dead-ends.
  if (!grid || grid.count === 0) return true;
  if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return false;

  const col = Math.floor(u * grid.cols);
  const row = Math.floor(v * grid.rows);
  return grid.cells[row * grid.cols + col] === 1;
}
