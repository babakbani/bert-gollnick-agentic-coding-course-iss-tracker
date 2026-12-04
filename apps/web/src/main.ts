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
import { latLonToVector3 } from './geo';
import { createInfoPanel } from './ui/infoPanel';
import { renderNotice } from './ui/notice';
import { createAstronautsPanel } from './ui/astronautsPanel';
import { createToolbar } from './ui/toolbar';
import { lightingFor, loadLayers, saveLayers, toggleLayer, type Layers } from './layers';
import type { Person } from './ui/groupByCraft';

const POLL_MS = 5000;
const $ = (id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`index.html is missing #${id}`);
  return el;
};

const view = createScene($('app'));
const { scene, camera, controls } = view;

// ---- layers (F011) ----
let layers: Layers = loadLayers(localStorage);
const toolbar = createToolbar($('toolbar'), (key) => {
  layers = toggleLayer(layers, key);
  saveLayers(layers, localStorage);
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
  marker.visible = layers.iss;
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

// ---- camera controls (F008) ----
let following = false;
controls.addEventListener('start', () => {
  following = false; // any manual drag ends follow mode
  controls.autoRotate = false;
});
const spherical = new Spherical();
function moveCamera(change: (s: Spherical) => void) {
  spherical.setFromVector3(camera.position.clone().sub(controls.target));
  change(spherical);
  spherical.radius = clampDistance(spherical.radius);
  spherical.makeSafe();
  camera.position.copy(controls.target).add(new Vector3().setFromSpherical(spherical));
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
    controls.target.set(0, 0, 0);
    camera.position.set(DEFAULT_CAMERA_POSITION.x, DEFAULT_CAMERA_POSITION.y, DEFAULT_CAMERA_POSITION.z);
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
  marker.visible = layers.iss;
  const f = fb ?? currentFix(now);
  const v = markerPosition(f.lat, f.lon, f.alt);
  marker.position.set(v.x, v.y, v.z);
  spacewalk.group.visible = layers.spacewalk && layers.iss;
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

// ---- apply layer toggles ----
function applyLayers() {
  toolbar.render(layers);
  marker.visible = layers.iss && to !== null;
  spacewalk.group.visible = layers.spacewalk && layers.iss && to !== null;
  paths.group.visible = layers.orbits;
  $('astros').hidden = !layers.astronauts;
  const light = lightingFor(layers.dayNight);
  view.ambient.intensity = light.ambient;
  view.sun.intensity = light.sun;
}
applyLayers();
