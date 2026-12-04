import './style.css';
import { Spherical, Vector3 } from 'three';
import { createScene, DEFAULT_CAMERA_POSITION } from './scene/createScene';
import { createIssMarker } from './scene/issMarker';
import { createPaths } from './scene/paths';
import { createSpacewalk, TETHER_SEGMENTS } from './scene/astronaut';
import { spacewalkPose, tetherPoints } from './spacewalk';
import { markerPosition } from './scene/markerPosition';
import { fetchJson, HttpError, startPolling, type IssReading } from './data/issClient';
import { INITIAL_STATE, nextState, type ConnectionState } from './data/connectionState';
import { easeInOut, lerpLatLon, type LatLon } from './interpolate';
import { createTrail, TRAIL_CAP } from './orbit/trail';
import { predictOrbit, propagateAt, type TleLines } from './orbit/propagate';
import { applyAction, clampDistance, isTypingTarget, keyToAction } from './controls';
import { subsolarPoint } from './sun';
import { skyBodies } from './astro/sky';
import { createSky } from './scene/sky';
import { latLonToVector3 } from './geo';
import { createInfoPanel } from './ui/infoPanel';
import { renderNotice } from './ui/notice';
import { createAstronautsPanel } from './ui/astronautsPanel';
import { createToolbar } from './ui/toolbar';
import { lightingFor, loadLayers, saveLayers, toggleLayer, type Layers } from './layers';
import {
  HEAVY_LAYERS,
  defaultCameraDistance,
  effectiveLayers,
  isCompact,
  isHeavy,
  loadCompactLayers,
  pixelRatioFor,
  saveCompactLayers,
  toggleCompactLayer,
} from './viewport';
import type { Person } from './ui/groupByCraft';
import { createObjectLayer } from './data/objectLayer';
import { createObjectCard } from './ui/objectCard';
import { isBehindEarth, nearestScreenPoint } from './scene/picking';
import { createObjectPoints } from './scene/objectPoints';
import { loadGroup, saveGroup, SATELLITE_GROUPS, type SatelliteGroupId } from './satelliteGroups';

const POLL_MS = 5000;
const $ = (id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`index.html is missing #${id}`);
  return el;
};

const view = createScene($('app'));
const { scene, camera, controls } = view;

// ---- layers (F011), with heavy layers off by default on small screens (F019) ----
let layers: Layers = loadLayers(localStorage); // the desktop choice
let compactOn = loadCompactLayers(localStorage); // heavy layers turned on in compact mode
let compact = isCompact(window.innerWidth, window.innerHeight);
let shown: Layers = effectiveLayers(layers, compact, compactOn); // what is applied right now
const toolbar = createToolbar($('toolbar'), (key) => {
  if (compact && isHeavy(key)) {
    compactOn = toggleCompactLayer(compactOn, key);
    saveCompactLayers(compactOn, localStorage);
  } else {
    layers = toggleLayer(layers, key);
    saveLayers(layers, localStorage);
  }
  applyLayers();
});

// ---- ISS marker with easing between fixes (F004) ----
const marker = createIssMarker();
scene.add(marker);

// ---- spacewalking astronaut on a tether (F013) ----
const spacewalk = createSpacewalk();
scene.add(spacewalk.group);
let from: (LatLon & { alt: number }) | null = null;
let to: (LatLon & { alt: number }) | null = null;
let arrivedAt = 0;
// Glide over the real time between fixes (upstream can take longer than the 5 s poll).
let glideMs = POLL_MS;

// ---- orbit paths (F007) ----
const trail = createTrail<Vector3>();
const predictionSamples = 92 * 2 + 1;
const paths = createPaths(TRAIL_CAP, predictionSamples);
scene.add(paths.group);
let tle: TleLines | null = null;

function refreshPrediction() {
  if (!tle) return;
  try {
    const pts = predictOrbit(tle, new Date(), 92, 30).map((p) => {
      const v = markerPosition(p.lat, p.lon, p.alt);
      return new Vector3(v.x, v.y, v.z);
    });
    paths.setPrediction(pts);
  } catch (err) {
    console.error('Orbit prediction failed', err);
  }
}

// ---- panels (F005, F006, F010) ----
const info = createInfoPanel($('info'));
const astros = createAstronautsPanel($('astros'));
const statusEl = $('status');
let connection: ConnectionState = INITIAL_STATE;
function setConnection(next: ConnectionState) {
  connection = next;
  renderNotice($('notice'), connection);
  statusEl.textContent = { loading: 'connecting...', ok: 'live', stale: 'stale', down: 'offline' }[connection.kind];
}
setConnection(INITIAL_STATE);

function onIss(r: IssReading) {
  setConnection(nextState(connection, { type: 'data', stale: r.stale, fetchedAt: r.fetchedAt }));
  info.update(r);
  const fix = { lat: r.latitude, lon: r.longitude, alt: r.altitude };
  from = to ? currentFix(performance.now()) : fix;
  to = fix;
  const now = performance.now();
  if (arrivedAt) glideMs = Math.min(20_000, Math.max(POLL_MS, now - arrivedAt));
  arrivedAt = now;
  const v = markerPosition(fix.lat, fix.lon, fix.alt);
  trail.push(new Vector3(v.x, v.y, v.z));
  paths.setTrail(trail.points());
  marker.visible = shown.iss;
}

function onIssError(err: unknown) {
  setConnection(nextState(connection, { type: 'error', status: err instanceof HttpError ? err.status : undefined }));
}

function currentFix(now: number) {
  if (!from || !to) return to!;
  const t = easeInOut((now - arrivedAt) / glideMs);
  const ll = lerpLatLon(from, to, t);
  return { ...ll, alt: from.alt + (to.alt - from.alt) * t };
}

// ---- polling, paused while the tab is hidden ----
let stopPolling: (() => void) | null = null;
const resume = () => {
  stopPolling ??= startPolling<IssReading>({ intervalMs: POLL_MS, fetchFn: fetch, onData: onIss, onError: onIssError });
};
const pause = () => {
  stopPolling?.();
  stopPolling = null;
};
document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
resume();

async function loadTle() {
  try {
    tle = await fetchJson<TleLines>('/api/iss/tle', fetch);
    refreshPrediction();
  } catch (err) {
    console.warn('TLE unavailable; no predicted orbit for now.', err);
  }
}
void loadTle();
setInterval(() => void loadTle(), 30 * 60 * 1000);
setInterval(refreshPrediction, 10 * 60 * 1000);

async function loadAstros() {
  try {
    const data = await fetchJson<{ people: Person[] }>('/api/astros', fetch);
    astros.update(data.people);
  } catch {
    astros.showError();
  }
}
void loadAstros();
setInterval(() => void loadAstros(), 60 * 60 * 1000);

// ---- day/night (F009) ----
function updateSun() {
  const s = subsolarPoint(new Date());
  const p = latLonToVector3(s.lat, s.lon, 0, 10);
  view.sun.position.set(p.x, p.y, p.z);
}
updateSun();
setInterval(updateSun, 60 * 1000);

// ---- sky: Sun, Moon and planets (F018) ----
const sky = createSky(getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#a3a6b0');
scene.add(sky.group);
const updateSky = () => {
  if (shown.sky) sky.update(skyBodies(new Date())); // no work while the layer is off
};
updateSky();
setInterval(updateSky, 60 * 1000);

// ---- camera controls (F008) ----
let following = false;
let cameraMoved = false; // the user orbited or zoomed since start or reset
/** Place the camera along the default direction, far enough back for the globe to fit (F019). */
function frameCamera() {
  const { x, y, z } = DEFAULT_CAMERA_POSITION;
  camera.position.set(x, y, z).setLength(defaultCameraDistance(camera.aspect));
}
frameCamera();
controls.addEventListener('start', () => {
  following = false; // any manual drag ends follow mode
  cameraMoved = true;
  controls.autoRotate = false;
});
const spherical = new Spherical();
function moveCamera(change: (s: Spherical) => void) {
  spherical.setFromVector3(camera.position.clone().sub(controls.target));
  change(spherical);
  spherical.radius = clampDistance(spherical.radius);
  spherical.makeSafe();
  camera.position.copy(controls.target).add(new Vector3().setFromSpherical(spherical));
  cameraMoved = true;
  controls.autoRotate = false;
}
const cameraTarget = {
  rotateLeft: (a: number) => moveCamera((s) => (s.theta += a)),
  rotateUp: (a: number) => moveCamera((s) => (s.phi -= a)),
  dolly: (f: number) => moveCamera((s) => (s.radius *= f)),
  toggleFollow: () => {
    following = !following;
    controls.autoRotate = false;
  },
  reset: () => {
    following = false;
    cameraMoved = false;
    controls.target.set(0, 0, 0);
    frameCamera();
    controls.autoRotate = true;
  },
};
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target as HTMLElement | null)) return;
  const action = keyToAction(e.key);
  if (!action) return;
  e.preventDefault();
  applyAction(action, cameraTarget);
});

// ---- per frame: ease the marker, follow it if asked ----
/** When live data is stale or down, keep the marker moving along the TLE prediction. */
function fallbackFix() {
  if (!tle || connection.kind === 'ok' || connection.kind === 'loading') return null;
  try {
    return propagateAt(tle, new Date());
  } catch {
    return null;
  }
}

view.onFrame((now) => {
  const fb = fallbackFix();
  if (fb && !to) to = fb; // no live fix yet: start from the prediction
  if (!to) return;
  marker.visible = shown.iss;
  const f = fb ?? currentFix(now);
  const v = markerPosition(f.lat, f.lon, f.alt);
  marker.position.set(v.x, v.y, v.z);
  spacewalk.group.visible = shown.spacewalk && shown.iss;
  if (spacewalk.group.visible) {
    const pose = spacewalkPose(v, now);
    spacewalk.update(pose.astronaut, tetherPoints(v, pose.control, pose.astronaut, TETHER_SEGMENTS));
  }
  if (following) {
    const dist = camera.position.distanceTo(controls.target);
    controls.target.set(0, 0, 0);
    camera.position.copy(marker.position).normalize().multiplyScalar(dist);
  }
});

// ---- debris layer (F015) ----
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const debris = createObjectLayer({ scene, color: cssVar('--debris') || 'tomato', onError: (m) => toolbar.setError('debris', m) });

// ---- satellites layer with group picker (F016) ----
let satGroup: SatelliteGroupId = loadGroup(localStorage);
const satellites = createObjectLayer({ scene, color: cssVar('--satellite') || 'skyblue', onError: (m) => toolbar.setError('satellites', m) });
const groupPicker = toolbar.addPicker('satellites', 'Satellite group', SATELLITE_GROUPS, satGroup, (id) => {
  satGroup = id as SatelliteGroupId;
  saveGroup(satGroup, localStorage);
  if (shown.satellites) void satellites.show(satGroup);
});

// ---- hover identification (F017) ----
const card = createObjectCard($('objectCard'));
const highlight = createObjectPoints(cssVar('--accent') || 'orange', 9);
scene.add(highlight.points);
const objectLayers = [debris, satellites];
let pointer: { x: number; y: number } | null = null;
let pickDirty = false;
let screenXY = new Float32Array(0);
const tmp = new Vector3();

function hideCard() {
  card.hide();
  highlight.points.visible = false;
}

function pick() {
  pickDirty = false;
  if (!pointer) return hideCard();
  const rect = view.renderer.domElement.getBoundingClientRect();
  let best: { layer: (typeof objectLayers)[number]; i: number; d: number } | null = null;
  for (const layer of objectLayers) {
    if (!layer.points.visible) continue;
    const { positions, count } = layer.drawn();
    if (screenXY.length < count * 2) screenXY = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      tmp.set(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!);
      const hidden = isBehindEarth(camera.position, tmp);
      tmp.project(camera);
      const ok = !hidden && tmp.z < 1;
      screenXY[i * 2] = ok ? rect.left + ((tmp.x + 1) / 2) * rect.width : Number.NaN;
      screenXY[i * 2 + 1] = ok ? rect.top + ((1 - tmp.y) / 2) * rect.height : Number.NaN;
    }
    const i = nearestScreenPoint(screenXY, count, pointer, 6);
    if (i !== null) {
      const d = Math.hypot(screenXY[i * 2]! - pointer.x, screenXY[i * 2 + 1]! - pointer.y);
      if (!best || d < best.d) best = { layer, i, d };
    }
  }
  const obj = best ? best.layer.objectAt(best.i) : undefined;
  if (!best || !obj) return hideCard();
  const { positions } = best.layer.drawn();
  highlight.update(new Float32Array(positions.subarray(best.i * 3, best.i * 3 + 3)), 1);
  highlight.points.visible = true;
  card.show(obj, pointer);
}

const canvas = view.renderer.domElement;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  pointer = { x: e.clientX, y: e.clientY };
  pickDirty = true;
});
canvas.addEventListener('pointerleave', () => {
  pointer = null;
  hideCard();
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  pointer = { x: e.clientX, y: e.clientY }; // a tap picks; a tap on empty space hides the card
  pickDirty = true;
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideCard();
});
view.onFrame(() => {
  if (pickDirty) pick();
});

// ---- apply layer toggles ----
const compactNote = $('compactNote');
function applyLayers() {
  shown = effectiveLayers(layers, compact, compactOn);
  toolbar.render(shown);
  const noteOn = compact && HEAVY_LAYERS.some((k) => !shown[k]);
  compactNote.hidden = !noteOn;
  compactNote.textContent = noteOn ? 'Heavy layers start off on small screens.' : '';
  marker.visible = shown.iss && to !== null;
  spacewalk.group.visible = shown.spacewalk && shown.iss && to !== null;
  paths.group.visible = shown.orbits;
  $('astros').hidden = !shown.astronauts;
  if (shown.debris) void debris.show('debris');
  else debris.hide();
  groupPicker.hidden = !shown.satellites;
  if (shown.satellites) void satellites.show(satGroup);
  else satellites.hide();
  hideCard();
  sky.group.visible = shown.sky;
  updateSky();
  const light = lightingFor(shown.dayNight);
  view.ambient.intensity = light.ambient;
  view.sun.intensity = light.sun;
}
applyLayers();

// ---- compact mode on small screens (F019) ----
let resizeTimer: ReturnType<typeof setTimeout> | undefined;
function onViewportChange() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const next = isCompact(window.innerWidth, window.innerHeight);
    if (next !== compact) {
      compact = next;
      view.renderer.setPixelRatio(pixelRatioFor(window.devicePixelRatio, compact));
      applyLayers();
    }
    if (!cameraMoved && !following) {
      camera.position.setLength(defaultCameraDistance(camera.aspect)); // keep the direction, refit
    }
  }, 150);
}
window.addEventListener('resize', onViewportChange);
window.addEventListener('orientationchange', onViewportChange);
