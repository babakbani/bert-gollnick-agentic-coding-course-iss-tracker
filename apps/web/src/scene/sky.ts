// Sky layer (F018): the Sun, Moon and planets as sprites at distance 45, with name labels.
// Directions are real (from src/astro); sizes and distances are not to scale.
import { CanvasTexture, Group, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import { latLonToVector3 } from '../geo';
import type { SkyBody } from '../astro/sky';

const DISTANCE = 45;

const STYLE: Record<string, { color: string; size: number }> = {
  Sun: { color: '#fff4d6', size: 4.5 },
  Moon: { color: '#d9d9d9', size: 1.6 },
  Mercury: { color: '#a8a8a8', size: 0.55 },
  Venus: { color: '#f3e3a0', size: 0.8 },
  Mars: { color: '#e0623a', size: 0.65 },
  Jupiter: { color: '#d8c3a0', size: 1.0 },
  Saturn: { color: '#e5c770', size: 0.9 },
  Uranus: { color: '#a9e4ea', size: 0.7 },
  Neptune: { color: '#4f7cf0', size: 0.7 },
};

/** A soft glowing disc: solid core fading to transparent. */
function discTexture(color: string, glow: boolean): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(glow ? 0.25 : 0.55, color);
  grad.addColorStop(glow ? 0.45 : 0.62, `${color}88`);
  grad.addColorStop(1, `${color}00`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function labelSprite(text: string, color: string): Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.font = '500 30px Inter, system-ui, sans-serif';
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 32);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(4, 1, 1);
  return s;
}

export function createSky(labelColor: string) {
  const group = new Group();
  group.visible = false;
  const items = new Map<string, { body: Sprite; label: Sprite; size: number }>();

  for (const [name, { color, size }] of Object.entries(STYLE)) {
    const body = new Sprite(
      new SpriteMaterial({ map: discTexture(color, name === 'Sun'), transparent: true, depthWrite: false }),
    );
    body.scale.set(size, size, 1);
    const label = labelSprite(name, labelColor);
    group.add(body, label);
    items.set(name, { body, label, size });
  }

  return {
    group,
    update(bodies: SkyBody[]) {
      for (const b of bodies) {
        const item = items.get(b.name);
        if (!item) continue;
        const p = latLonToVector3(b.lat, b.lon, 0, DISTANCE);
        item.body.position.set(p.x, p.y, p.z);
        // label just below the body on screen: nudge towards the south celestial pole (-Y)
        item.label.position.set(p.x, p.y - item.size * 0.5 - 0.6, p.z);
      }
    },
  };
}
