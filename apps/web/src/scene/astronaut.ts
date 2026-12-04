import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
} from 'three';
import type { Vec3 } from '../geo';

export const TETHER_SEGMENTS = 24;

/** Cartoon astronaut sprite plus its tether line, grouped so one toggle hides both. */
export function createSpacewalk(size = 0.07) {
  const material = new SpriteMaterial({ color: 0xffffff });
  new TextureLoader().load('/icons/astronaut.svg', (tex) => {
    tex.colorSpace = SRGBColorSpace;
    material.map = tex;
    material.needsUpdate = true;
  });
  const astronaut = new Sprite(material);
  astronaut.scale.set(size, size, 1);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array((TETHER_SEGMENTS + 1) * 3), 3));
  const tether = new Line(geometry, new LineBasicMaterial({ color: 0xf2f2f4, transparent: true, opacity: 0.7 }));
  tether.frustumCulled = false;

  const group = new Group();
  group.add(tether, astronaut);
  group.visible = false;

  return {
    group,
    update(astronautPos: Vec3, tetherPts: readonly Vec3[]) {
      astronaut.position.set(astronautPos.x, astronautPos.y, astronautPos.z);
      const attr = geometry.getAttribute('position') as Float32BufferAttribute;
      tetherPts.forEach((p, i) => attr.setXYZ(i, p.x, p.y, p.z));
      attr.needsUpdate = true;
    },
  };
}
