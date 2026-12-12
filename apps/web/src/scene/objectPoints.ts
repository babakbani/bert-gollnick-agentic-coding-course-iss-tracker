import { BufferGeometry, Color, Float32BufferAttribute, Points, PointsMaterial } from 'three';

// The same blend as slerpInto in ../orbit/keyframes.ts: the direction turns along the great
// circle, the distance from the centre changes linearly (F047).
const SLERP_GLSL = /* glsl */ `
attribute vec3 positionNext;
uniform float uBlend;
vec3 f047Slerp(vec3 a, vec3 b, float f) {
  float ra = length(a);
  float rb = length(b);
  if (ra < 1e-6 || rb < 1e-6) return mix(a, b, f);
  vec3 ua = a / ra;
  vec3 ub = b / rb;
  float w = acos(clamp(dot(ua, ub), -1.0, 1.0));
  vec3 d = w < 1e-4 ? mix(ua, ub, f) : (sin((1.0 - f) * w) * ua + sin(f * w) * ub) / sin(w);
  return normalize(d) * mix(ra, rb, f);
}
`;

/**
 * One draw call for thousands of objects: pixel-size dots, positions replaced in place.
 * Each dot is drawn between two keyframes, `position` (A) and `positionNext` (B), blended on the
 * graphics card by `setBlend` every frame (F047).
 * With `perPointSize`, each dot gets its own size in pixels from `sizes` (F020).
 * With `perPointColor`, each dot gets its own colour (linear r, g, b) from `colors` (F037).
 */
export function createObjectPoints(color: string, sizePx = 2.5, perPointSize = false, perPointColor = false) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(3), 3));
  geometry.setAttribute('positionNext', new Float32BufferAttribute(new Float32Array(3), 3));
  geometry.setDrawRange(0, 0);
  const material = new PointsMaterial({
    color: new Color(perPointColor ? 'white' : color), // three.js multiplies this with the colour per dot
    vertexColors: perPointColor,
    size: perPointSize ? 1 : sizePx,
    sizeAttenuation: false,
  });
  if (perPointColor) geometry.setAttribute('color', new Float32BufferAttribute(new Color(color).toArray(), 3));
  if (perPointSize) geometry.setAttribute('pointSize', new Float32BufferAttribute(new Float32Array(1).fill(sizePx), 1));
  const blend = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBlend = blend;
    let vs = shader.vertexShader
      .replace('void main() {', `${SLERP_GLSL}\nvoid main() {`)
      .replace('#include <begin_vertex>', 'vec3 transformed = f047Slerp(position, positionNext, uBlend);');
    if (perPointSize) {
      // The stock shader's `size` already includes the pixel ratio; scale it per dot.
      vs = vs
        .replace('uniform float size;', 'uniform float size;\nattribute float pointSize;')
        .replace('gl_PointSize = size;', 'gl_PointSize = size * pointSize;');
    }
    shader.vertexShader = vs;
  };
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;

  /** Replace both keyframes, and the sizes and colours that go with them. */
  const updateKeyframes = (a: Float32Array, b: Float32Array, count: number, sizes?: Float32Array, colors?: Float32Array) => {
    geometry.setAttribute('position', new Float32BufferAttribute(a, 3));
    geometry.setAttribute('positionNext', new Float32BufferAttribute(b, 3));
    if (perPointSize && sizes) geometry.setAttribute('pointSize', new Float32BufferAttribute(sizes, 1));
    if (perPointColor && colors) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setDrawRange(0, count);
  };

  return {
    points,
    updateKeyframes,
    /** One set of positions for both keyframes: the dots stand still. */
    update(positions: Float32Array, count: number, sizes?: Float32Array, colors?: Float32Array) {
      updateKeyframes(positions, positions, count, sizes, colors);
    },
    /** How far each dot is from keyframe A towards B, from 0 to 1 (F047). */
    setBlend(f: number) {
      blend.value = f;
    },
    blend: () => blend.value,
    /**
     * Change the drawn positions in place, without new graphics memory; for every frame (F045).
     * Both keyframes get the written positions, so the dots are drawn exactly there.
     */
    move(write: (positions: Float32Array) => void) {
      const position = geometry.getAttribute('position');
      const next = geometry.getAttribute('positionNext');
      const a = position.array as Float32Array;
      write(a);
      if (next.array !== a) (next.array as Float32Array).set(a.subarray(0, Math.min(a.length, next.array.length)));
      position.needsUpdate = true;
      next.needsUpdate = true;
    },
  };
}
