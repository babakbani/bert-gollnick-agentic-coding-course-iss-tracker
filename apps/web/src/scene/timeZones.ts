// Time zones layer (F027): real zone borders (Natural Earth, public domain) drawn just above
// the globe as one LineSegments draw call, with HTML labels "UTC+2 · 14:05" at each offset.
// The data file is fetched the first time the layer is shown.
import { BufferGeometry, Color, Float32BufferAttribute, LineBasicMaterial, LineSegments, Vector3, type Camera, type Scene } from 'three';
import { latLonToVector3 } from '../geo';
import { hideOverlappingLabels } from '../orbit/altitudeRings';
import { facesCamera, parseTimeZones, ringToSegments, zoneLabel, type Zone } from '../timeZones';

const BORDER_RADIUS = 1.003;
export const TIME_ZONES_URL = '/data/time_zones.json';

export interface TimeZonesLayer {
  setVisible(on: boolean): Promise<void>;
  update(camera: Camera, now: Date, size: { width: number; height: number }): void;
}

export function createTimeZones(
  scene: Scene,
  labelBox: HTMLElement,
  color: string,
  status: { busy(on: boolean): void; error(message: string | null): void },
  load: () => Promise<unknown> = () => fetch(TIME_ZONES_URL).then((r) => {
    if (!r.ok) throw new Error(`time zones: HTTP ${r.status}`);
    return r.json();
  }),
): TimeZonesLayer {
  let lines: LineSegments | null = null;
  let loading: Promise<void> | null = null;
  let visible = false;
  let labels: { zone: Zone; el: HTMLSpanElement; at: Vector3 }[] = [];
  let lastMinute = -1;
  const p = new Vector3();

  async function build() {
    status.busy(true);
    try {
      const data = parseTimeZones(await load());
      const segments: number[] = [];
      for (const z of data.zones) for (const ring of z.rings) segments.push(...ringToSegments(ring, BORDER_RADIUS));
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(segments, 3));
      lines = new LineSegments(g, new LineBasicMaterial({ color: new Color(color), transparent: true, opacity: 0.35, depthWrite: false }));
      lines.visible = visible;
      scene.add(lines);
      // Larger zones first, so they win when labels overlap.
      labels = [...data.zones]
        .sort((a, b) => b.area - a.area)
        .map((zone) => {
          const el = document.createElement('span');
          labelBox.append(el);
          const v = latLonToVector3(zone.anchor[1], zone.anchor[0], 0, BORDER_RADIUS);
          return { zone, el, at: new Vector3(v.x, v.y, v.z) };
        });
      status.error(null);
    } catch (e) {
      status.error(e instanceof Error ? e.message : 'time zones could not be loaded');
      loading = null; // allow a retry next time the layer is turned on
    } finally {
      status.busy(false);
    }
  }

  return {
    async setVisible(on) {
      visible = on;
      labelBox.hidden = !on;
      if (lines) lines.visible = on;
      if (on && !loading) loading = build();
      if (on) await loading;
    },
    update(camera, now, size) {
      if (!visible || !lines) return;
      const minute = Math.floor(now.getTime() / 60000);
      if (minute !== lastMinute) {
        lastMinute = minute;
        for (const l of labels) l.el.textContent = zoneLabel(l.zone.offset, now);
      }
      const cam = camera.position.toArray();
      const spots: { x: number; y: number }[] = [];
      const front: (typeof labels)[number][] = [];
      for (const l of labels) {
        l.el.hidden = true;
        if (!facesCamera(l.at.toArray(), cam)) continue;
        p.copy(l.at).project(camera);
        spots.push({ x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height });
        front.push(l);
      }
      const keep = hideOverlappingLabels(spots, 44);
      front.forEach((l, i) => {
        if (!keep[i]) return;
        l.el.hidden = false;
        l.el.style.transform = `translate(${spots[i]!.x}px, ${spots[i]!.y}px) translate(-50%, -50%)`;
      });
    },
  };
}
