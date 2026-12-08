// Controller for a satellite or debris layer: loads a group, runs the worker once per second,
// and feeds the dots. Thin glue over tested pieces (batch, satellitesClient, objectPoints).
import type { Color, Scene } from 'three';
import { createObjectPoints } from '../scene/objectPoints';
import { createLatest } from './latest';
import { fetchSatellites, type SpaceObject } from './satellitesClient';

const TICK_MS = 1000;
const FAST_TICK_MS = 100;
const REFRESH_MS = 2 * 60 * 60 * 1000; // matches the API's CelesTrak limit
const RETRY_MS = 60 * 1000; // after a failed refresh

export function createObjectLayer(opts: {
  scene: Scene;
  color: string;
  onError: (message: string | null) => void;
  /** Optional dot size in pixels per object (F020: debris by radar size). */
  sizeOf?: (o: SpaceObject) => number;
  /** Optional colour per object (F037: debris by cloud); `color` is used for all otherwise. */
  colorOf?: (o: SpaceObject) => Color;
  /** Optional choice of which downloaded objects to show (F037); call `refilter` when it changes. */
  filter?: (objects: SpaceObject[]) => SpaceObject[];
  /** The app clock in ms (F028); defaults to real time. */
  now?: () => number;
  /** True while time runs faster than real time: positions are updated up to 10 times a second (F028). */
  fast?: () => boolean;
}) {
  const now = opts.now ?? Date.now;
  const dots = createObjectPoints(opts.color, 2.5, Boolean(opts.sizeOf), Boolean(opts.colorOf));
  opts.scene.add(dots.points);
  const worker = new Worker(new URL('../orbit/satWorker.ts', import.meta.url), { type: 'module' });

  let group: string | null = null;
  let loadedAt = 0;
  let downloaded: SpaceObject[] = [];
  let sent: SpaceObject[] = []; // the objects the worker has, after the filter
  let loadId = 0; // counts what was sent; replies for an older number are ignored (F037)
  let sentColors: Float32Array | undefined; // r, g, b per sent object, worked out once (F038)
  let objects: SpaceObject[] = []; // the objects the drawn dots belong to
  let indices: Int32Array = new Int32Array(0);
  let count = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let wanted: string | null = null; // the last chosen group
  let on = false; // the layer is turned on, perhaps still loading
  const latest = createLatest(); // a newer choice of group makes older downloads irrelevant (F038)
  let loading: { group: string; done: Promise<boolean> } | null = null;
  let lastAttempt = 0;

  let waiting = false; // a tick is with the worker; do not queue more
  let lastTick = 0;
  worker.onmessage = (e: MessageEvent<{ loadId: number; positions: Float32Array; indices: Int32Array; count: number }>) => {
    if (e.data.loadId !== loadId) return; // for the previous objects; a newer tick is on its way
    waiting = false;
    if (!timer) return; // hidden meanwhile
    ({ indices, count } = e.data);
    objects = sent;
    let sizes: Float32Array | undefined;
    if (opts.sizeOf) {
      sizes = new Float32Array(count);
      for (let i = 0; i < count; i++) sizes[i] = opts.sizeOf(objects[indices[i]!]!);
    }
    let colors: Float32Array | undefined;
    if (sentColors) {
      colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const from = indices[i]! * 3;
        colors[i * 3] = sentColors[from]!;
        colors[i * 3 + 1] = sentColors[from + 1]!;
        colors[i * 3 + 2] = sentColors[from + 2]!;
      }
    }
    dots.update(e.data.positions, count, sizes, colors);
  };
  const tick = () => {
    waiting = true;
    lastTick = Date.now();
    worker.postMessage({ type: 'tick', time: now() });
  };

  /** Give the worker the chosen objects and ask for their positions. */
  const send = () => {
    sent = opts.filter ? opts.filter(downloaded) : downloaded;
    if (opts.colorOf) {
      const all = new Float32Array(sent.length * 3);
      for (const [i, o] of sent.entries()) opts.colorOf(o).toArray(all, i * 3);
      sentColors = all;
    }
    loadId++;
    worker.postMessage({ type: 'load', loadId, records: sent.map(({ line1, line2 }) => ({ line1, line2 })) });
    tick();
  };

  /** Download a group and start using it; false when it failed or a newer choice was made meanwhile. */
  async function download(g: string): Promise<boolean> {
    const job = latest.start();
    lastAttempt = Date.now();
    try {
      const res = await fetchSatellites(g, fetch);
      if (!latest.isCurrent(job)) return false;
      downloaded = res.objects;
      group = g;
      loadedAt = Date.now();
      opts.onError(null);
      send();
      return true;
    } catch {
      if (latest.isCurrent(job)) opts.onError('Data unavailable. Turn the layer off and on to retry.');
      return false;
    } finally {
      if (latest.isCurrent(job)) loading = null;
    }
  }
  /** Start a download, or join the one already running for the same group. */
  const load = (g: string): Promise<boolean> => {
    if (loading?.group !== g) loading = { group: g, done: download(g) };
    return loading.done;
  };
  const isOld = () => Date.now() - loadedAt > REFRESH_MS;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    dots.points.visible = false;
  };

  return {
    points: dots.points,
    async show(g: string) {
      on = true;
      wanted = g;
      if (group !== g || isOld()) {
        const ok = await load(g);
        if (!on || wanted !== g) return; // turned off, or another group chosen meanwhile
        if (!ok) {
          if (group !== g) stop(); // do not leave the previous group's dots under the new name
          return;
        }
      } else if (loading) {
        latest.start(); // back to the group already here: drop the other download
        loading = null;
      }
      dots.points.visible = true;
      timer ??= setInterval(() => {
        if (isOld() && group && !loading && Date.now() - lastAttempt > RETRY_MS) void load(group);
        if (waiting && Date.now() - lastTick < 5 * TICK_MS) return;
        if (opts.fast?.() || Date.now() - lastTick >= TICK_MS) tick();
      }, FAST_TICK_MS);
    },
    /** Apply a changed `filter` to the objects already downloaded, without a new request (F037). */
    refilter() {
      if (group) send();
    },
    hide() {
      on = false;
      stop();
    },
    /** The object drawn at draw index `i` (for hover, F017). */
    objectAt(i: number): SpaceObject | undefined {
      return i < count ? objects[indices[i]!] : undefined;
    },
    drawn: () => ({ positions: dots.points.geometry.getAttribute('position').array as Float32Array, count }),
  };
}
