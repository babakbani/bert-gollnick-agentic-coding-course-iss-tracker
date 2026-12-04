// Pure helpers for hovering over dots (F017).
import type { Vec3 } from '../geo';

/** Index of the closest screen point within `maxPx` of the pointer, or null. NaN points are skipped. */
export function nearestScreenPoint(
  xy: Float32Array,
  count: number,
  pointer: { x: number; y: number },
  maxPx: number,
): number | null {
  let best: number | null = null;
  let bestD2 = maxPx * maxPx;
  for (let i = 0; i < count; i++) {
    const dx = xy[i * 2]! - pointer.x;
    const dy = xy[i * 2 + 1]! - pointer.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  return best;
}

/** True if the globe (radius `r`, at the origin) hides `p` from the camera. */
export function isBehindEarth(camera: Vec3, p: Vec3, r = 1): boolean {
  const dx = p.x - camera.x, dy = p.y - camera.y, dz = p.z - camera.z;
  const dd = dx * dx + dy * dy + dz * dz;
  const t = -(camera.x * dx + camera.y * dy + camera.z * dz) / dd;
  if (t <= 0 || t >= 1) return false; // closest approach is not between camera and point
  const cx = camera.x + dx * t, cy = camera.y + dy * t, cz = camera.z + dz * t;
  return cx * cx + cy * cy + cz * cz < r * r;
}

/** Card position next to the pointer, flipped to stay inside the viewport. */
export function placeCard(
  pointer: { x: number; y: number },
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 16,
): { left: number; top: number } {
  let left = pointer.x + gap;
  let top = pointer.y + gap;
  if (left + card.width > viewport.width) left = pointer.x - gap - card.width;
  if (top + card.height > viewport.height) top = pointer.y - gap - card.height;
  return { left: Math.max(0, left), top: Math.max(0, top) };
}
