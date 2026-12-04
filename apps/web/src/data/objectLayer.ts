// Controller for a satellite or debris layer: loads a group, runs the worker once per second,
// and feeds the dots. Thin glue over tested pieces (batch, satellitesClient, objectPoints).
import type { Scene } from 'three';
import { createObjectPoints } from '../scene/objectPoints';
import { fetchSatellites, type SpaceObject } from './satellitesClient';

const TICK_MS = 1000;
const REFRESH_MS = 2 * 60 * 60 * 1000; // matches the API's CelesTrak limit

export function createObjectLayer(opts: {
  scene: Scene;
  color: string;
  onError: (message: string | null) => void;
}) {
  const dots = createObjectPoints(opts.color);
  opts.scene.add(dots.points);
  const worker = new Worker(new URL('../orbit/satWorker.ts', import.meta.url), { type: 'module' });

  let group: string | null = null;
  let loadedAt = 0;
  let objects: SpaceObject[] = [];
  let indices: Int32Array = new Int32Array(0);
  let count = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let loading: Promise<void> | null = null;

  worker.onmessage = (e: MessageEvent<{ positions: Float32Array; indices: Int32Array; count: number }>) => {
    if (!timer) return; // hidden meanwhile
    ({ indices, count } = e.data);
    dots.update(e.data.positions, count);
  };
  const tick = () => worker.postMessage({ type: 'tick', time: Date.now() });

  async function load(g: string) {
    try {
      const res = await fetchSatellites(g, fetch);
      objects = res.objects;
      group = g;
      loadedAt = Date.now();
      worker.postMessage({ type: 'load', records: objects.map(({ line1, line2 }) => ({ line1, line2 })) });
      opts.onError(null);
      tick();
    } catch {
      opts.onError('Data unavailable. Turn the layer off and on to retry.');
      throw new Error('load failed');
    }
  }

  return {
    points: dots.points,
    async show(g: string) {
      if (group !== g || Date.now() - loadedAt > REFRESH_MS) {
        loading ??= load(g).finally(() => (loading = null));
        try {
          await loading;
        } catch {
          return;
        }
      }
      dots.points.visible = true;
      timer ??= setInterval(() => {
        if (Date.now() - loadedAt > REFRESH_MS && group) void load(group).catch(() => {});
        tick();
      }, TICK_MS);
    },
    hide() {
      clearInterval(timer);
      timer = undefined;
      dots.points.visible = false;
    },
    /** The object drawn at draw index `i` (for hover, F017). */
    objectAt(i: number): SpaceObject | undefined {
      return i < count ? objects[indices[i]!] : undefined;
    },
    drawn: () => ({ positions: dots.points.geometry.getAttribute('position').array as Float32Array, count }),
  };
}
