import { BufferGeometry, Color, Float32BufferAttribute, Points, PointsMaterial } from 'three';

/**
 * One draw call for thousands of objects: pixel-size dots, positions replaced in place.
 * With `perPointSize`, each dot gets its own size in pixels from `update(..., sizes)` (F020).
 * With `perPointColor`, each dot gets its own colour (linear r, g, b) from `update(..., colors)` (F037).
 */
export function createObjectPoints(color: string, sizePx = 2.5, perPointSize = false, perPointColor = false) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(3), 3));
  geometry.setDrawRange(0, 0);
  const material = new PointsMaterial({
    color: new Color(perPointColor ? 'white' : color), // three.js multiplies this with the colour per dot
    vertexColors: perPointColor,
    size: perPointSize ? 1 : sizePx,
    sizeAttenuation: false,
  });
  if (perPointColor) geometry.setAttribute('color', new Float32BufferAttribute(new Color(color).toArray(), 3));
  if (perPointSize) {
    geometry.setAttribute('pointSize', new Float32BufferAttribute(new Float32Array(1).fill(sizePx), 1));
    // The stock shader's `size` already includes the pixel ratio; scale it per dot.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('uniform float size;', 'uniform float size;\nattribute float pointSize;')
        .replace('gl_PointSize = size;', 'gl_PointSize = size * pointSize;');
    };
  }
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  return {
    points,
    update(positions: Float32Array, count: number, sizes?: Float32Array, colors?: Float32Array) {
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      if (perPointSize && sizes) geometry.setAttribute('pointSize', new Float32BufferAttribute(sizes, 1));
      if (perPointColor && colors) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
      geometry.setDrawRange(0, count);
    },
    /** Change the drawn positions in place, without new graphics memory; for every frame (F045). */
    move(write: (positions: Float32Array) => void) {
      const position = geometry.getAttribute('position');
      write(position.array as Float32Array);
      position.needsUpdate = true;
    },
  };
}
