import { BufferGeometry, Color, Float32BufferAttribute, Points, PointsMaterial } from 'three';

/** One draw call for thousands of objects: fixed pixel-size dots, positions replaced in place. */
export function createObjectPoints(color: string, sizePx = 2.5) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(3), 3));
  geometry.setDrawRange(0, 0);
  const material = new PointsMaterial({ color: new Color(color), size: sizePx, sizeAttenuation: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  return {
    points,
    update(positions: Float32Array, count: number) {
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      geometry.setDrawRange(0, count);
    },
  };
}
