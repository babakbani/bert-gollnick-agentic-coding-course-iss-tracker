// Keyframes for smooth satellite and debris motion (F047). The worker computes positions at a few
// moments (keyframes); every frame the dots are blended between two of them, along the curve.
// Pure: no three.js imports. The GLSL in scene/objectPoints.ts follows slerpInto.

/** Simulated time between keyframes: 1 s at 1x, otherwise `rate` x 100 ms (10 worker runs a second). */
export function keyframeSpanMs(rate: number): number {
  return rate <= 1 ? 1000 : rate * 100;
}

/** Where `now` lies between keyframes A and B, from 0 to 1. Waits at B when the next one is late. */
export function blendFraction(now: number, tA: number, tB: number): number {
  if (tB <= tA) return 1;
  return Math.min(1, Math.max(0, (now - tA) / (tB - tA)));
}

/**
 * Blend point `a` (at offset `ai`) towards point `b` (at `bi`) by `f`, writing to `out` at `oi`:
 * the direction turns along the great circle, the distance from the centre changes linearly.
 */
export function slerpInto(
  a: ArrayLike<number>,
  ai: number,
  b: ArrayLike<number>,
  bi: number,
  f: number,
  out: { [i: number]: number },
  oi: number,
): void {
  const ax = a[ai]!, ay = a[ai + 1]!, az = a[ai + 2]!;
  const bx = b[bi]!, by = b[bi + 1]!, bz = b[bi + 2]!;
  const ra = Math.hypot(ax, ay, az);
  const rb = Math.hypot(bx, by, bz);
  if (ra === 0 || rb === 0) {
    out[oi] = ax + (bx - ax) * f;
    out[oi + 1] = ay + (by - ay) * f;
    out[oi + 2] = az + (bz - az) * f;
    return;
  }
  const cos = Math.min(1, Math.max(-1, (ax * bx + ay * by + az * bz) / (ra * rb)));
  const w = Math.acos(cos);
  let ka: number;
  let kb: number;
  if (w < 1e-6) {
    ka = 1 - f;
    kb = f;
  } else {
    const s = Math.sin(w);
    ka = Math.sin((1 - f) * w) / s;
    kb = Math.sin(f * w) / s;
  }
  // Unit directions blended, then scaled to the blended distance.
  const dx = (ka * ax) / ra + (kb * bx) / rb;
  const dy = (ka * ay) / ra + (kb * by) / rb;
  const dz = (ka * az) / ra + (kb * bz) / rb;
  const len = Math.hypot(dx, dy, dz) || 1;
  const r = ra + (rb - ra) * f;
  out[oi] = (dx / len) * r;
  out[oi + 1] = (dy / len) * r;
  out[oi + 2] = (dz / len) * r;
}

/** `slerpInto` for one point given as [x, y, z]. */
export function slerpPoint(a: ArrayLike<number>, b: ArrayLike<number>, f: number): number[] {
  const out = [0, 0, 0];
  slerpInto(a, 0, b, 0, f, out, 0);
  return out;
}

export interface KeyframeState {
  tA: number;
  tB: number;
  /** A request is with the worker. */
  pending: boolean;
  /** The keyframe after B has arrived and waits for the clock to pass B. */
  queued: boolean;
}

export type KeyframeRequest = { next: number } | { pair: [number, number] } | null;

/**
 * What to ask the worker for: nothing, the keyframe after B, or a fresh pair (no keyframes yet,
 * or the clock jumped outside [tA, tB + span], for example a new speed or "Live").
 */
export function nextKeyframeRequest(state: KeyframeState | null, now: number, rate: number): KeyframeRequest {
  const span = keyframeSpanMs(rate);
  if (state?.pending) return null;
  if (!state || now < state.tA || now > state.tB + span) return { pair: [now, now + span] };
  if (state.queued) return null;
  return { next: state.tB + span };
}

export interface Keyframe {
  /** Packed scene positions of the drawn objects. */
  positions: Float32Array;
  /** Input index of each drawn object, ascending. */
  indices: Int32Array;
  count: number;
}

/**
 * Keep only the objects both keyframes have (one may fail to propagate at one moment), in the
 * same order, so dot i is the same object in A and B.
 */
export function alignKeyframes(a: Keyframe, b: Keyframe): { a: Float32Array; b: Float32Array; indices: Int32Array; count: number } {
  const n = Math.min(a.count, b.count);
  const outA = new Float32Array(n * 3);
  const outB = new Float32Array(n * 3);
  const indices = new Int32Array(n);
  let i = 0;
  let j = 0;
  let count = 0;
  while (i < a.count && j < b.count) {
    const ia = a.indices[i]!;
    const ib = b.indices[j]!;
    if (ia < ib) i++;
    else if (ib < ia) j++;
    else {
      outA.set(a.positions.subarray(i * 3, i * 3 + 3), count * 3);
      outB.set(b.positions.subarray(j * 3, j * 3 + 3), count * 3);
      indices[count++] = ia;
      i++;
      j++;
    }
  }
  return { a: outA, b: outB, indices, count };
}
