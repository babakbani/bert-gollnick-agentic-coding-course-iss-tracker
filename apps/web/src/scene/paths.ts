import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  Uint32BufferAttribute,
  type Vector3Like,
} from 'three';
import { fadeIn, ribbonVertices, taper } from '../orbit/taper';
import { attachHead } from '../orbit/trailSource';

const TRAIL_COLOR = new Color(0xf59e0b);
const PREDICTION_COLOR = new Color(0x38bdf8);
/** Largest gap joined between the trail and the marker (F031); a 5 s glide is about 0.0075. */
const MAX_HEAD_GAP = 0.1;
type P = readonly [number, number, number];

/**
 * The past trail as a camera-facing ribbon (F029): widest and brightest at the ISS, narrowing
 * and fading to nothing at its oldest end. `capacity` points plus the live head at the marker.
 */
function createRibbon(capacity: number) {
  const max = capacity + 1;
  const geometry = new BufferGeometry();
  const position = new Float32BufferAttribute(new Float32Array(max * 2 * 3), 3);
  const color = new Float32BufferAttribute(new Float32Array(max * 2 * 4), 4);
  const index = new Uint32Array((max - 1) * 6);
  for (let k = 0; k < max - 1; k++) index.set([2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2], k * 6);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  geometry.setIndex(new Uint32BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;

  let points: P[] = [];
  const pts: P[] = [];
  const widths: number[] = [];
  const verts: number[] = [];
  return {
    mesh,
    setPoints(next: readonly (readonly [number, number, number])[]) {
      points = next.slice(-capacity).map((p) => [p[0], p[1], p[2]]);
    },
    /** Rebuild the strip for this camera, ending exactly at `head` (the marker). Call every frame. */
    update(camera: Vector3Like, head: Vector3Like | null) {
      pts.length = 0;
      // End at the gliding marker, but never join a far one with a straight line (F031).
      pts.push(...(head ? attachHead(points, [head.x, head.y, head.z], MAX_HEAD_GAP) : points));
      const n = pts.length;
      if (n < 2) {
        geometry.setDrawRange(0, 0);
        return;
      }
      widths.length = n;
      for (let i = 0; i < n; i++) {
        const t = taper(i, n);
        widths[i] = t.width;
        for (const v of [2 * i, 2 * i + 1]) color.setXYZW(v, TRAIL_COLOR.r, TRAIL_COLOR.g, TRAIL_COLOR.b, t.opacity);
      }
      ribbonVertices(pts, [camera.x, camera.y, camera.z], widths, verts);
      (position.array as Float32Array).set(verts);
      position.needsUpdate = true;
      color.needsUpdate = true;
      geometry.setDrawRange(0, (n - 1) * 6);
    },
  };
}

/** The predicted next orbit: dashed, fading in from the ISS (F029). */
function createPrediction(capacity: number) {
  const geometry = new BufferGeometry();
  const position = new Float32BufferAttribute(new Float32Array(capacity * 3), 3);
  const color = new Float32BufferAttribute(new Float32Array(capacity * 4), 4);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  geometry.setDrawRange(0, 0);
  const material = new LineDashedMaterial({ vertexColors: true, dashSize: 0.03, gapSize: 0.02, transparent: true, depthWrite: false });
  const line = new Line(geometry, material);
  line.frustumCulled = false;
  return {
    line,
    setPoints(points: readonly Vector3Like[]) {
      const n = Math.min(points.length, capacity);
      for (let j = 0; j < n; j++) {
        position.setXYZ(j, points[j]!.x, points[j]!.y, points[j]!.z);
        color.setXYZW(j, PREDICTION_COLOR.r, PREDICTION_COLOR.g, PREDICTION_COLOR.b, fadeIn(j, n));
      }
      position.needsUpdate = true;
      color.needsUpdate = true;
      geometry.setDrawRange(0, n);
      line.computeLineDistances();
    },
  };
}

/** Trail (past) and predicted next orbit, grouped so one toggle hides both. */
export function createPaths(trailCapacity: number, predictionCapacity: number) {
  const trail = createRibbon(trailCapacity);
  const prediction = createPrediction(predictionCapacity);
  const group = new Group();
  group.add(trail.mesh, prediction.line);
  return { group, setTrail: trail.setPoints, setPrediction: prediction.setPoints, update: trail.update };
}
