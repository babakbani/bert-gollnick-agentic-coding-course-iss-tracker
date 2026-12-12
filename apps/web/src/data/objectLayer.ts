// Controller for a satellite or debris layer: loads a group, asks the worker for positions at a
// few moments (keyframes) and blends the dots between them every frame (F047). Thin glue over
// tested pieces (batch, keyframes, satellitesClient, objectPoints).
import type { Color, Scene } from 'three';
import { DROP_SECONDS, dropRadius } from '../scene/dropIn';
import { createObjectPoints } from '../scene/objectPoints';
import { alignKeyframes, blendFraction, nextKeyframeRequest, slerpInto, type Keyframe } from '../orbit/keyframes';
import { createLatest } from './latest';
import { fetchSatellites, type SpaceObject } from './satellitesClient';

const REFRESH_CHECK_MS = 1000;
const LOST_REPLY_MS = 5000; // a worker reply this late is given up on
const REFRESH_MS = 2 * 60 * 60 * 1000; // matches the API's CelesTrak limit
const RETRY_MS = 60 * 1000; // after a failed refresh
const OUT_OF_SIGHT = 1000; // Earth radii, beyond the camera's range

type TimedKeyframe = Keyframe & { time: number };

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
  /** Optional: when it returns true, the dots drop in from space each time the layer is turned on (F045). */
  dropIn?: () => boolean;
  /** The app clock in ms (F028); defaults to real time. */
  now?: () => number;
  /** How fast the app clock runs (F028); sets the spacing of the keyframes (F047). Defaults to 1. */
  rate?: () => number;
}) {
  const now = opts.now ?? Date.now;
  const rate = opts.rate ?? (() => 1);
  const dots = createObjectPoints(opts.color, 2.5, Boolean(opts.sizeOf), Boolean(opts.colorOf));
  opts.scene.add(dots.points);
  const worker = new Worker(new URL('../orbit/satWorker.ts', import.meta.url), { type: 'module' });

  let group: string | null = null;
  let loadedAt = 0;
  let downloaded: SpaceObject[] = [];
  let sent: SpaceObject[] = []; // the objects the worker has, after the filter
  let loadId = 0; // counts what was sent; replies for an older number are ignored (F037)
  let sentColors: Float32Array | undefined; // r, g, b per sent object, worked out once (F038)
  let timer: ReturnType<typeof setInterval> | undefined;
  let wanted: string | null = null; // the last chosen group
  let on = false; // the layer is turned on, perhaps still loading
  const latest = createLatest(); // a newer choice of group makes older downloads irrelevant (F038)
  let loading: { group: string; done: Promise<boolean> } | null = null;
  let lastAttempt = 0;
  let drop: 'waiting' | number | null = null; // waiting for the first positions, or when it started (F045)

  // Keyframes (F047): A and B are drawn, `queued` is the one after B.
  let kA: TimedKeyframe | null = null;
  let kB: TimedKeyframe | null = null;
  let queued: TimedKeyframe | null = null;
  let reqId = 0;
  let pending = 0; // the request id with the worker, or 0
  let pendingSince = 0;
  // What the dots are drawn from: A and B aligned to the same objects.
  let objects: SpaceObject[] = []; // the objects the drawn dots belong to
  let indices: Int32Array = new Int32Array(0);
  let count = 0;
  let alignedA: Float32Array = new Float32Array(0);
  let alignedB: Float32Array = new Float32Array(0);
  let sizes: Float32Array | undefined;
  let colors: Float32Array | undefined;
  let blend = 0;
  let drawnCache: { blend: number; source: Float32Array; positions: Float32Array } | null = null;

  const ask = (times: number[]) => {
    pending = ++reqId;
    pendingSince = Date.now();
    worker.postMessage({ type: 'tick', reqId: pending, times });
  };
  const resetKeyframes = () => {
    kA = kB = queued = null;
    pending = 0;
  };

  /** Send A and B to the dots, with the sizes and colours of their objects. */
  const upload = (a: TimedKeyframe, b: TimedKeyframe) => {
    const aligned = alignKeyframes(a, b);
    ({ indices, count } = aligned);
    alignedA = aligned.a;
    alignedB = aligned.b;
    objects = sent;
    sizes = undefined;
    if (opts.sizeOf) {
      sizes = new Float32Array(count);
      for (let i = 0; i < count; i++) sizes[i] = opts.sizeOf(objects[indices[i]!]!);
    }
    colors = undefined;
    if (sentColors) {
      colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) colors.set(sentColors.subarray(indices[i]! * 3, indices[i]! * 3 + 3), i * 3);
    }
    // While dropping in, the drawn positions are rewritten every frame: give the dots copies.
    const dropping = drop !== null;
    dots.updateKeyframes(dropping ? alignedA.slice() : alignedA, dropping ? alignedB.slice() : alignedB, count, sizes, colors);
    drawnCache = null;
    if (drop === 'waiting') {
      drop = performance.now();
      dots.points.visible = true;
    }
  };

  worker.onmessage = (e: MessageEvent<{ loadId: number; reqId: number; frames: TimedKeyframe[] }>) => {
    if (e.data.reqId !== pending) return; // given up on, or the layer started again meanwhile
    pending = 0;
    if (e.data.loadId !== loadId || !timer) return; // for the previous objects, or hidden meanwhile
    const frames = e.data.frames;
    if (frames.length === 2) {
      [kA, kB] = frames as [TimedKeyframe, TimedKeyframe];
      queued = null;
      upload(kA, kB);
    } else {
      queued = frames[0] ?? null;
    }
    step(); // before these positions are drawn, so no dot flashes at its final place
  };

  /** Positions at blend `f`, worked out on the CPU (hover and the drop-in). */
  const blended = (f: number, out: Float32Array) => {
    for (let i = 0; i < count; i++) slerpInto(alignedA, i * 3, alignedB, i * 3, f, out, i * 3);
    return out;
  };

  /** Every frame: move on to the next keyframe, ask for more, and blend the dots (F047, F045). */
  const step = () => {
    if (!timer) return;
    const t = now();
    if (queued && kB && t >= kB.time) {
      kA = kB;
      kB = queued;
      queued = null;
      upload(kA, kB);
    }
    if (pending && Date.now() - pendingSince > LOST_REPLY_MS) pending = 0;
    if (!pending) {
      const state = kA && kB ? { tA: kA.time, tB: kB.time, pending: false, queued: queued !== null } : null;
      const req = nextKeyframeRequest(state, t, rate());
      if (req && 'pair' in req) {
        queued = null;
        ask(req.pair);
      } else if (req) ask([req.next]);
    }
    blend = kA && kB ? blendFraction(t, kA.time, kB.time) : blend;
    dots.setBlend(blend);
    if (typeof drop !== 'number') return;
    const since = (performance.now() - drop) / 1000;
    dots.move((out) => {
      blended(blend, out);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = [out[i * 3]!, out[i * 3 + 1]!, out[i * 3 + 2]!];
        const radius = Math.hypot(x, y, z);
        const scale = (dropRadius(radius, since, objects[indices[i]!]!.noradId) ?? OUT_OF_SIGHT) / radius;
        out[i * 3] = x * scale;
        out[i * 3 + 1] = y * scale;
        out[i * 3 + 2] = z * scale;
      }
    });
    if (since >= DROP_SECONDS) {
      drop = null;
      dots.updateKeyframes(alignedA, alignedB, count, sizes, colors); // back to blending on the graphics card
    }
  };
  const startDrop = () => {
    drop = opts.dropIn?.() ? 'waiting' : null;
  };

  /** Give the worker the chosen objects and ask for their first pair of keyframes. */
  const send = () => {
    sent = opts.filter ? opts.filter(downloaded) : downloaded;
    if (opts.colorOf) {
      const all = new Float32Array(sent.length * 3);
      for (const [i, o] of sent.entries()) opts.colorOf(o).toArray(all, i * 3);
      sentColors = all;
    }
    loadId++;
    worker.postMessage({ type: 'load', loadId, records: sent.map(({ line1, line2 }) => ({ line1, line2 })) });
    resetKeyframes(); // the old dots stay until the new pair is here
    step();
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
    resetKeyframes(); // a fresh pair when shown again
    dots.points.visible = false;
  };

  return {
    points: dots.points,
    async show(g: string) {
      if (!on) startDrop(); // not when another layer was switched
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
      if (drop !== 'waiting') dots.points.visible = true; // else with the first positions
      timer ??= setInterval(() => {
        if (isOld() && group && !loading && Date.now() - lastAttempt > RETRY_MS) void load(group);
      }, REFRESH_CHECK_MS);
      step(); // ask for the first pair of keyframes now
    },
    /** Apply a changed `filter` to the objects already downloaded, without a new request (F037). */
    refilter() {
      if (group) send(); // the dots change in place, without the drop-in animation (F045)
    },
    hide() {
      on = false;
      drop = null;
      stop();
    },
    step,
    /** True while the dots are not in their places yet (F045). */
    dropping: () => drop !== null,
    /** The object drawn at draw index `i` (for hover, F017). */
    objectAt(i: number): SpaceObject | undefined {
      return i < count ? objects[indices[i]!] : undefined;
    },
    /** Where the dots are drawn right now, worked out only when asked (hover, F017). */
    drawn: () => {
      if (!drawnCache || drawnCache.blend !== blend || drawnCache.source !== alignedA) {
        const out = drawnCache && drawnCache.positions.length >= count * 3 ? drawnCache.positions : new Float32Array(count * 3);
        drawnCache = { blend, source: alignedA, positions: blended(blend, out) };
      }
      return { positions: drawnCache.positions, count };
    },
  };
}
