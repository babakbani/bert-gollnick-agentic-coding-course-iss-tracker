// Altitude rings at the globe's edge (F021): one camera-facing circle per altitude, drawn at
// the silhouette of the sphere at that altitude, with HTML labels at their upper right.
import { BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop, Vector3, type Camera, type Scene } from 'three';
import { displayRadius } from '../orbit/displayRadius';
import { hideOverlappingLabels, silhouetteCircle, type Ring } from '../orbit/altitudeRings';

const SEGMENTS = 128;
const MAX_RINGS = 5;
const Z = new Vector3(0, 0, 1);

function unitCircle(): BufferGeometry {
  const pts = new Float32Array(SEGMENTS * 3);
  for (let i = 0; i < SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    pts[i * 3] = Math.cos(a);
    pts[i * 3 + 1] = Math.sin(a);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return g;
}

export function createAltitudeRings(scene: Scene, labelBox: HTMLElement, colors: { ring: string; iss: string }) {
  const group = new Group();
  group.visible = false;
  scene.add(group);
  const circle = unitCircle();
  const make = (color: string, opacity: number) =>
    new LineBasicMaterial({ color: new Color(color), transparent: true, opacity, depthTest: false, depthWrite: false });
  const refMat = make(colors.ring, 0.5);
  const issMat = make(colors.iss, 0.85);
  const lines = Array.from({ length: MAX_RINGS }, () => {
    const l = new LineLoop(circle, refMat);
    l.renderOrder = -1; // drawn first, so the dots stay on top
    group.add(l);
    return l;
  });
  const labels = lines.map(() => {
    const span = document.createElement('span');
    labelBox.append(span);
    return span;
  });

  const dir = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const p = new Vector3();

  return {
    setVisible(on: boolean) {
      group.visible = on;
      labelBox.hidden = !on;
    },
    /** Call every frame while visible. `size` is the canvas size in CSS pixels. */
    update(camera: Camera, rings: Ring[], size: { width: number; height: number }) {
      if (!group.visible) return;
      const d = camera.position.length();
      dir.copy(camera.position).normalize();
      right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      const spots: { x: number; y: number }[] = [];
      const shown: number[] = [];
      lines.forEach((line, i) => {
        const ring = rings[i];
        const c = ring ? silhouetteCircle(displayRadius(ring.altKm), d) : null;
        line.visible = c !== null;
        labels[i]!.hidden = true;
        if (!ring || !c) return;
        line.material = ring.iss ? issMat : refMat;
        line.position.copy(dir).multiplyScalar(c.offset);
        line.quaternion.setFromUnitVectors(Z, dir);
        line.scale.setScalar(c.radius);
        // Label anchor: the ring's upper right as seen on screen.
        p.copy(line.position).addScaledVector(right, c.radius * Math.SQRT1_2).addScaledVector(up, c.radius * Math.SQRT1_2);
        p.project(camera);
        spots.push({ x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height });
        shown.push(i);
      });
      const keep = hideOverlappingLabels(spots);
      shown.forEach((i, k) => {
        const span = labels[i]!;
        span.hidden = !keep[k];
        span.textContent = rings[i]!.label;
        span.className = rings[i]!.iss ? 'iss' : '';
        span.style.transform = `translate(${spots[k]!.x + 4}px, ${spots[k]!.y - 16}px)`;
      });
    },
  };
}
