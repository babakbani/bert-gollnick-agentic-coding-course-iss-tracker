import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  type Vector3Like,
} from 'three';

/** A line whose points are replaced in place; capacity is fixed up front. */
function createLine(capacity: number, material: LineBasicMaterial | LineDashedMaterial) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(capacity * 3), 3));
  geometry.setDrawRange(0, 0);
  const line = new Line(geometry, material);
  line.frustumCulled = false;
  return {
    line,
    setPoints(points: readonly Vector3Like[]) {
      const attr = geometry.getAttribute('position') as Float32BufferAttribute;
      const n = Math.min(points.length, capacity);
      for (let i = 0; i < n; i++) attr.setXYZ(i, points[i]!.x, points[i]!.y, points[i]!.z);
      attr.needsUpdate = true;
      geometry.setDrawRange(0, n);
      if (material instanceof LineDashedMaterial) line.computeLineDistances();
    },
  };
}

/** Trail (past, solid) and predicted next orbit (dashed), grouped so one toggle hides both. */
export function createPaths(trailCapacity: number, predictionCapacity: number) {
  const trail = createLine(trailCapacity, new LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9 }));
  const prediction = createLine(
    predictionCapacity,
    new LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.03, gapSize: 0.02, transparent: true, opacity: 0.8 }),
  );
  const group = new Group();
  group.add(trail.line, prediction.line);
  return { group, setTrail: trail.setPoints, setPrediction: prediction.setPoints };
}
