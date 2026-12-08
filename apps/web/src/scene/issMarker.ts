import { Sprite, SpriteMaterial, TextureLoader, SRGBColorSpace } from 'three';

/** Size of the ISS icon in scene units (Earth radius = 1). */
export const ISS_MARKER_SIZE = 0.15;

/** ISS icon sprite. Position it with markerPosition(); size is in scene units. */
export function createIssMarker(size = ISS_MARKER_SIZE): Sprite {
  const material = new SpriteMaterial({ color: 0xffffff, depthTest: true });
  new TextureLoader().load('/icons/iss.svg', (tex) => {
    tex.colorSpace = SRGBColorSpace;
    material.map = tex;
    material.needsUpdate = true;
  });
  const sprite = new Sprite(material);
  sprite.scale.set(size, size, 1);
  sprite.visible = false; // shown once the first position arrives
  return sprite;
}
