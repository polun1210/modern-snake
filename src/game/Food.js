/**
 * Food spawning.
 * Pure and injectable (`rng`), so it is deterministic under test.
 */

export function spawnFood(cols, rows, occupiedCells, rng = Math.random) {
  const occupied = new Set(occupiedCells.map((p) => `${p.x},${p.y}`));
  const freeCount = cols * rows - occupied.size;
  if (freeCount <= 0) return null;

  // Fast path: random sampling with a bounded retry count.
  const maxTries = Math.min(freeCount * 6, 500);
  for (let i = 0; i < maxTries; i++) {
    const x = Math.floor(rng() * cols);
    const y = Math.floor(rng() * rows);
    if (!occupied.has(`${x},${y}`)) return { x, y };
  }

  // Deterministic fallback — O(cells), guarantees termination (E02).
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!occupied.has(`${x},${y}`)) return { x, y };
    }
  }
  return null;
}
