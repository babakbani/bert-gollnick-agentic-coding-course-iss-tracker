import { Sprite, SpriteMaterial, TextureLoader, SRGBColorSpace } from 'three';

/** ISS icon sprite. Position it with markerPosition(); size is in scene units. */
export function createIssMarker(size = 0.12): Sprite {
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
