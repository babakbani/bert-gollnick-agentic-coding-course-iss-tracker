import './style.css';
import { Color, Spherical, Vector3 } from 'three';
import { createScene, DEFAULT_CAMERA_POSITION } from './scene/createScene';
import { createIssMarker } from './scene/issMarker';
import { createPaths } from './scene/paths';
import { createSpacewalk, TETHER_SEGMENTS } from './scene/astronaut';
import { spacewalkPose, tetherPoints } from './spacewalk';
import { markerPosition } from './scene/markerPosition';
import { fetchJson, HttpError, startPolling, type IssReading } from './data/issClient';
import { INITIAL_STATE, nextState, type ConnectionState } from './data/connectionState';
import { easeInOut, lerpLatLon, type LatLon } from './interpolate';
import { TRAIL_CAP } from './orbit/trail';
import { createTrailSource, type P } from './orbit/trailSource';
import { toolbarNeedsOwnRow } from './ui/headerLayout';
import { predictOrbit, propagateAt, type TleLines } from './orbit/propagate';
import { applyAction, clampDistance, isTypingTarget, keyToAction } from './controls';
import { subsolarPoint } from './sun';
import { effectsFor, GRAPHICS_LEVELS, loadGraphicsLevel, saveGraphicsLevel, type GraphicsLevel } from './graphics';
import { skyBodies } from './astro/sky';
import { createSky } from './scene/sky';
import { EARTH_RADIUS_KM, latLonToVector3 } from './geo';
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
import { dotSizeFor } from './scene/debrisSize';
import { createAltitudeRings } from './scene/altitudeRings';
import { createTimeZones } from './scene/timeZones';
import { angleBetween, glideFraction, resetDuration, turnTowards, tweenFrame, type Vec3, type View } from './cameraTween';
import { CHASE_DEFAULTS, chasePose, FOLLOW_TILT_DEG, followDirection, LOCK_PITCH_DEG, travelDirection } from './orbit/chaseCamera';
import { ringsFor } from './orbit/altitudeRings';
import { altitudeFromDisplayRadius } from './orbit/displayRadius';
import { CARD_ICONS, orbitalSpeedKmh, rcsBand } from './identify';
import { backToLive, createClock, formatSimTime, isLive, setRate, simTime, spinAngle, SPEEDS } from './simClock';
import { loadSpinPaused, saveSpinPaused, shouldSpin } from './spin';
import { inEarthShadow, periodFromTle, simulatedOrbit } from './orbit/simIss';
import { loadGroup, satelliteKind, saveGroup, SATELLITE_GROUPS, SATELLITE_KINDS, type SatelliteGroupId, type SatelliteKind } from './satelliteGroups';
import { DEBRIS_CLOUDS, DEBRIS_SOURCES, debrisSource, filterDebris, loadDebrisSource, saveDebrisSource, type DebrisSourceId } from './debrisSources';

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

// ---- app clock (F028): one source of time, can run faster than real time ----
let clock = createClock(Date.now());
const appNow = () => simTime(clock, Date.now());
const appDate = () => new Date(appNow());
const clockLive = () => isLive(clock, Date.now());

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
const trail = createTrailSource(); // live history, drawn only while the clock is live (F031)
const predictionSamples = 92 * 2 + 1;
const paths = createPaths(TRAIL_CAP, predictionSamples);
scene.add(paths.group);
let tle: TleLines | null = null;

function refreshPrediction() {
  if (!tle) return;
  try {
    const pts = predictOrbit(tle, appDate(), 92, 30).map((p) => {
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

// ---- header layout (F034): toolbar on its own row when it would cover the title or time ----
function placeToolbar() {
  const toolbarEl = $('toolbar');
  // The toolbar is centred, so the wider of the two sides decides: the title, or the crew panel (F040).
  const crew = $('astros');
  const rightSide = crew.hidden ? 0 : window.innerWidth - crew.getBoundingClientRect().left;
  const side = Math.max($('hud').getBoundingClientRect().right, rightSide);
  const below = toolbarNeedsOwnRow(window.innerWidth, toolbarEl.offsetWidth, side);
  document.body.classList.toggle('toolbar-below', below);
}
const headerObserver = new ResizeObserver(placeToolbar);
headerObserver.observe($('toolbar'));
headerObserver.observe($('hud'));
headerObserver.observe($('astros'));
window.addEventListener('resize', placeToolbar);
let connection: ConnectionState = INITIAL_STATE;
function setConnection(next: ConnectionState) {
  connection = next;
  renderNotice($('notice'), connection);
  if (clockLive()) statusEl.textContent = { loading: 'connecting...', ok: 'live', stale: 'stale', down: 'offline' }[connection.kind];
}
setConnection(INITIAL_STATE);

let lastReading: IssReading | null = null;
function onIss(r: IssReading) {
  setConnection(nextState(connection, { type: 'data', stale: r.stale, fetchedAt: r.fetchedAt }));
  lastReading = r;
  if (clockLive()) info.update(r); // while time is sped up the panel shows the simulated ISS (F028)
  const fix = { lat: r.latitude, lon: r.longitude, alt: r.altitude };
  from = to ? currentFix(performance.now()) : fix;
  to = fix;
  const now = performance.now();
  if (arrivedAt) glideMs = Math.min(20_000, Math.max(POLL_MS, now - arrivedAt));
  arrivedAt = now;
  const v = markerPosition(fix.lat, fix.lon, fix.alt);
  const drawn = trail.onLiveFix([v.x, v.y, v.z], clockLive());
  if (drawn) paths.setTrail(drawn);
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
  const s = subsolarPoint(appDate());
  const p = latLonToVector3(s.lat, s.lon, 0, 10);
  view.sun.position.set(p.x, p.y, p.z);
  view.atmosphere.setSunDirection(p); // glow and twilight follow the same Sun (F046)
}
updateSun();
setInterval(updateSun, 60 * 1000);

// ---- sky: Sun, Moon and planets (F018) ----
const sky = createSky(getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#a3a6b0');
scene.add(sky.group);
const updateSky = () => {
  if (shown.sky) sky.update(skyBodies(appDate())); // no work while the layer is off
};
updateSky();
setInterval(updateSky, 60 * 1000);

// ---- camera controls (F008) ----
let following = false;
let cameraMoved = false; // the user orbited or zoomed since start or reset
let spinBlocked = false; // the user took the camera since the last reset or resume (F028)
/** Place the camera along the default direction, far enough back for the globe to fit (F019). */
function frameCamera() {
  const { x, y, z } = DEFAULT_CAMERA_POSITION;
  camera.position.set(x, y, z).setLength(defaultCameraDistance(camera.aspect));
}
frameCamera();
// ---- follow mode (F008) starts with a glide from the current view (F042) ----
let glide: 'start' | { t0: number; duration: number; progress: number } | null = null; // 'start': at the next frame with an ISS position
function setFollowing(on: boolean) {
  following = on;
  if (glide) controls.enableDamping = true;
  glide = on && !reducedMotion() ? 'start' : null;
}
/** Move the camera to the follow direction: gliding at first, then exactly on it. */
function followStep(goal: Vec3, now: number) {
  const offset = camera.position.clone().sub(controls.target);
  const distance = offset.length();
  const from = offset.normalize().toArray() as Vec3;
  if (glide === 'start') {
    const duration = resetDuration(angleBetween(from, goal), distance, distance);
    glide = duration > 0 ? { t0: now, duration, progress: 0 } : null;
    if (glide) controls.enableDamping = false; // leftover drag momentum must not pull the camera away
  }
  let fraction = 1;
  if (glide) {
    const progress = easeInOut((now - glide.t0) / 1000 / glide.duration);
    fraction = glideFraction(glide.progress, progress);
    glide.progress = progress;
    if (progress >= 1) {
      glide = null;
      controls.enableDamping = true;
    }
  }
  controls.target.multiplyScalar(1 - fraction); // back to the Earth's centre
  camera.position.fromArray(fraction < 1 ? turnTowards(from, goal, fraction) : goal).multiplyScalar(distance).add(controls.target);
}
// ---- animated reset (F022): glide back to the start view instead of jumping ----
let tween: { start: View; end: View; duration: number; t0: number } | null = null;
function stopTween() {
  if (!tween) return;
  tween = null;
  controls.enableDamping = true;
}
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
function startReset() {
  stopTween();
  const offset = camera.position.clone().sub(controls.target);
  const start: View = { dir: offset.clone().normalize().toArray() as Vec3, distance: offset.length(), target: controls.target.toArray() as Vec3 };
  const { x, y, z } = DEFAULT_CAMERA_POSITION;
  const end: View = { dir: new Vector3(x, y, z).normalize().toArray() as Vec3, distance: defaultCameraDistance(camera.aspect), target: [0, 0, 0] };
  const duration = resetDuration(angleBetween(start.dir, end.dir), start.distance, end.distance);
  if (duration === 0 || reducedMotion()) {
    controls.target.set(0, 0, 0);
    frameCamera();
    spinBlocked = false;
    return;
  }
  spinBlocked = true;
  controls.enableDamping = false; // leftover drag momentum must not pull the camera off the path
  tween = { start, end, duration, t0: performance.now() };
}
view.onFrame(() => {
  if (!tween) return;
  const f = tweenFrame(tween.start, tween.end, tween.duration, (performance.now() - tween.t0) / 1000);
  controls.target.fromArray(f.target);
  camera.position.fromArray(f.dir).multiplyScalar(clampDistance(f.distance)).add(controls.target);
  if (f.done) {
    stopTween();
    spinBlocked = false;
  }
});

controls.addEventListener('start', () => {
  stopTween(); // a drag, wheel or pinch hands control back at once (F022)
  setFollowing(false); // any manual drag ends follow mode
  cameraMoved = true;
  spinBlocked = true;
});
const spherical = new Spherical();
function moveCamera(change: (s: Spherical) => void) {
  spherical.setFromVector3(camera.position.clone().sub(controls.target));
  change(spherical);
  spherical.radius = clampDistance(spherical.radius);
  spherical.makeSafe();
  camera.position.copy(controls.target).add(new Vector3().setFromSpherical(spherical));
  cameraMoved = true;
  spinBlocked = true;
}
const cameraTarget = {
  rotateLeft: (a: number) => {
    setLocked(false);
    moveCamera((s) => (s.theta += a));
  },
  rotateUp: (a: number) => {
    setLocked(false);
    moveCamera((s) => (s.phi -= a));
  },
  dolly: (f: number) => (locked ? zoomChase(f) : moveCamera((s) => (s.radius *= f))),
  toggleLock: () => {
    if (locked) return setLocked(false);
    if (!shown.iss || !to) return showToast('ISS position not available');
    setLocked(true);
  },
  toggleSpin: () => setSpinPaused(!spinPaused),
  toggleFollow: () => {
    setLocked(false);
    stopTween();
    setFollowing(!following);
    followDir.set(0, 0, 0); // pick a fresh tilted direction (F033)
    spinBlocked = true;
  },
  reset: () => {
    setLocked(false);
    setFollowing(false);
    cameraMoved = false;
    startReset(); // animated (F022); jumps when already there or with reduced motion
  },
};
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target as HTMLElement | null)) return;
  const action = keyToAction(e.key);
  if (!action) return;
  e.preventDefault();
  if (action !== 'reset') stopTween(); // any other camera key takes over (F022)
  applyAction(action, cameraTarget);
});

// ---- per frame: ease the marker, follow it if asked ----
/** When live data is stale or down, keep the marker moving along the TLE prediction. */
function fallbackFix() {
  if (!tle) return null;
  const live = clockLive();
  if (live && (connection.kind === 'ok' || connection.kind === 'loading')) return null;
  try {
    return propagateAt(tle, live ? new Date() : appDate()); // simulated time: always from the TLE (F028)
  } catch {
    return null;
  }
}

/**
 * While time is not live: the ISS, its trail and the predicted orbit for this frame, from one
 * calculation, so the lines never lag behind the marker (F041). Null when there is nothing to draw.
 */
function simulatedFix() {
  if (!tle || clockLive() || !paths.group.visible) return null;
  try {
    const o = simulatedOrbit(tle, appDate());
    paths.setTrail(trail.onSimulated(o.trail.map(toPoint)));
    paths.setPrediction(o.prediction.map((p) => markerPosition(p.lat, p.lon, p.alt)));
    return o.now;
  } catch {
    return null; // simulateIss reports it once a second
  }
}

view.onFrame((now) => {
  const fb = simulatedFix() ?? fallbackFix();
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
    // Tilted out of the orbit plane so the trail curves (F033); keep the last good direction.
    const travel = travelDir();
    const dir = travel ? followDirection(marker.position.toArray() as Vec3, travel, FOLLOW_TILT_DEG) : null;
    if (dir) followDir.fromArray(dir);
    else if (followDir.lengthSq() === 0) followDir.copy(marker.position).normalize(); // straight above until there is motion
    followStep(followDir.toArray() as Vec3, now);
  }
  if (locked) rideAlong();
  prevMarker.copy(marker.position);
  if (paths.group.visible) paths.update(camera.position, shown.iss ? marker.position : null); // tapered trail (F029)
});

// ---- ISS lock view (F025): the camera rides behind and above the ISS ----
let locked = false;
let chaseZoom = 1; // 0.5x to 4x of the default distance
let lastPose: ReturnType<typeof chasePose> = null;
const prevMarker = new Vector3();
const followDir = new Vector3(); // last good follow camera direction (F033)
function setLocked(on: boolean) {
  if (on === locked) return;
  locked = on;
  controls.enabled = !on;
  lastPose = null;
  if (on) {
    stopTween();
    setFollowing(false);
    cameraMoved = true;
    spinBlocked = true;
  } else {
    camera.up.set(0, 1, 0);
    controls.target.set(0, 0, 0);
    controls.update();
  }
}
function zoomChase(factor: number) {
  chaseZoom = Math.min(4, Math.max(0.5, chaseZoom * factor));
}
/** Direction of travel: from the TLE one second ahead, else from the last frame's movement. */
function travelDir(): Vec3 | null {
  if (tle) {
    try {
      const t = appNow();
      const a = propagateAt(tle, new Date(t));
      const b = propagateAt(tle, new Date(t + 1000));
      const pa = markerPosition(a.lat, a.lon, a.alt);
      const pb = markerPosition(b.lat, b.lon, b.alt);
      return travelDirection([pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]);
    } catch {
      // fall through to the marker's own movement
    }
  }
  return travelDirection(prevMarker.toArray() as Vec3, marker.position.toArray() as Vec3);
}
function rideAlong() {
  const dir = travelDir();
  const pose = dir
    ? chasePose(marker.position.toArray() as Vec3, dir, {
        back: CHASE_DEFAULTS.back * chaseZoom,
        rise: CHASE_DEFAULTS.rise * chaseZoom,
        pitchDeg: LOCK_PITCH_DEG, // F035: look 30 degrees down at the Earth
      })
    : null;
  if (pose) lastPose = pose; // keep the previous pose when there is no motion yet
  if (!lastPose) return;
  camera.up.fromArray(lastPose.up);
  camera.position.fromArray(lastPose.position);
  camera.lookAt(...lastPose.lookAt);
}
const sceneCanvas = view.renderer.domElement;
sceneCanvas.addEventListener('pointerdown', () => setLocked(false)); // a drag leaves the lock view
sceneCanvas.addEventListener(
  'wheel',
  (e) => {
    if (!locked) return;
    e.preventDefault();
    zoomChase(e.deltaY > 0 ? 1.1 : 1 / 1.1);
  },
  { passive: false },
);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function showToast(text: string) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3000);
}

// ---- the Earth's turn, pause and time speed (F028) ----
const Y_AXIS = new Vector3(0, 1, 0);
let spinPaused = loadSpinPaused(localStorage);
const spinBtn = $('spinBtn');
const liveBtn = $('liveBtn');
const speedBtns = SPEEDS.map((rate) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = `${rate}x`;
  b.addEventListener('click', () => setSpeed(rate));
  $('speeds').append(b);
  return { rate, b };
});
function setSpinPaused(on: boolean) {
  spinPaused = on;
  if (!on) spinBlocked = false; // resuming is an explicit request to turn again
  saveSpinPaused(localStorage, on);
  renderTimeControls();
}
spinBtn.addEventListener('click', () => setSpinPaused(!spinPaused));
function setSpeed(rate: number) {
  clock = setRate(clock, rate, Date.now());
  onClockChange();
}
liveBtn.addEventListener('click', () => {
  clock = backToLive(Date.now());
  onClockChange();
});
function onClockChange() {
  renderTimeControls();
  updateSun();
  updateSky();
  if (clockLive()) {
    paths.setTrail(trail.onBackToLive()); // back to the live trail and prediction
    refreshPrediction();
    if (lastReading) info.update(lastReading);
    setConnection(connection);
  } else {
    simulateIss();
  }
}
function renderTimeControls() {
  spinBtn.setAttribute('aria-pressed', String(spinPaused));
  spinBtn.setAttribute('aria-label', spinPaused ? 'Resume spin' : 'Pause spin');
  spinBtn.classList.toggle('paused', spinPaused);
  for (const { rate, b } of speedBtns) b.setAttribute('aria-pressed', String(clock.rate === rate));
  liveBtn.hidden = clockLive();
}
renderTimeControls();

const toPoint = (p: { lat: number; lon: number; alt: number }): P => {
  const v = markerPosition(p.lat, p.lon, p.alt);
  return [v.x, v.y, v.z];
};
/** The info panel and status text for the simulated time, from the TLE (F028). The lines: simulatedFix. */
function simulateIss() {
  if (!tle) return;
  const d = appDate();
  try {
    const p = propagateAt(tle, d);
    const period = periodFromTle(tle.line2);
    const sun = subsolarPoint(d);
    const sv = latLonToVector3(sun.lat, sun.lon, 0, 1);
    const pv = latLonToVector3(p.lat, p.lon, p.alt, EARTH_RADIUS_KM);
    info.simulate(
      { ...p, speedKmh: period ? orbitalSpeedKmh(period, p.alt) : null, eclipsed: inEarthShadow([pv.x, pv.y, pv.z], [sv.x, sv.y, sv.z]) },
      d,
    );
    statusEl.textContent = formatSimTime(d);
  } catch (err) {
    console.error('Simulated ISS failed', err);
  }
}

let lastSimMs = appNow();
let lastIssSim = 0;
view.onFrame(() => {
  const real = Date.now();
  const sim = simTime(clock, real);
  const dt = (sim - lastSimMs) / 1000;
  lastSimMs = sim;
  const spin = shouldSpin({ paused: spinPaused, userMoved: spinBlocked, following, locked, tweening: tween !== null });
  if (spin && dt > 0 && dt < 86_400) {
    camera.position.sub(controls.target).applyAxisAngle(Y_AXIS, spinAngle(dt)).add(controls.target);
  }
  if (clock.rate > 1) {
    // Every frame while time is sped up, so the Sun, Moon, planets and lighting glide (F047).
    updateSun();
    updateSky();
  }
  if (!clockLive() && real - lastIssSim > 1000) {
    lastIssSim = real;
    simulateIss();
  }
  liveBtn.hidden = clockLive();
});

// ---- Graphics menu (F046): Basic, Atmosphere, Full ----
let graphicsLevel: GraphicsLevel = loadGraphicsLevel(localStorage);
const applyGraphics = () => view.atmosphere.setEffects(effectsFor(graphicsLevel, shown));
const graphicsPicker = toolbar.addColourMenu(
  'earthSkin',
  'Graphics',
  GRAPHICS_LEVELS.map((l) => ({ ...l, tokens: [] })),
  graphicsLevel,
  (id) => {
    graphicsLevel = id as GraphicsLevel;
    saveGraphicsLevel(graphicsLevel, localStorage);
    applyGraphics();
  },
);

// ---- debris layer (F015) with cloud picker (F037) ----
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let debrisChoice: DebrisSourceId = loadDebrisSource(localStorage);
const debrisColor = cssVar('--debris') || 'tomato';
const unknownCloudColor = new Color(debrisColor);
const cloudColors = new Map(DEBRIS_CLOUDS.map((c) => [c.id, new Color(cssVar(c.token) || debrisColor)]));
const debris = createObjectLayer({
  scene,
  color: debrisColor,
  colorOf: (o) => {
    const cloud = debrisSource(o.name);
    return (cloud && cloudColors.get(cloud)) || unknownCloudColor;
  },
  filter: (objects) => filterDebris(objects, debrisChoice),
  onError: (m) => toolbar.setError('debris', m),
  sizeOf: (o) => dotSizeFor(rcsBand(o.rcsM2)), // bigger dots for bigger radar size (F020)
  dropIn: () => !reducedMotion(), // rain in from space (F045)
  now: appNow,
  rate: () => clock.rate, // keyframe spacing (F047)
});
view.onFrame(debris.step); // keyframe blending (F047) and drop-in (F045)

const debrisPicker = toolbar.addColourMenu(
  'debris',
  'Debris cloud',
  DEBRIS_SOURCES.map((s) => ({ id: s.id, label: s.label, tokens: s.token ? [s.token] : DEBRIS_CLOUDS.map((c) => c.token) })),
  debrisChoice,
  (id) => {
    debrisChoice = id as DebrisSourceId;
    saveDebrisSource(debrisChoice, localStorage);
    hideCard(); // it may belong to a dot that is about to go
    debris.refilter();
  },
);

// ---- satellites layer with group picker (F016), coloured by kind (F038) ----
let satGroup: SatelliteGroupId = loadGroup(localStorage);
const satelliteColor = cssVar('--satellite') || 'skyblue';
const kindColors = Object.fromEntries(
  SATELLITE_KINDS.map((k) => [k.id, new Color(cssVar(k.token) || satelliteColor)]),
) as Record<SatelliteKind, Color>;
const satellites = createObjectLayer({
  scene,
  color: satelliteColor,
  colorOf: (o) => kindColors[satelliteKind(o.name)],
  onError: (m) => toolbar.setError('satellites', m),
  now: appNow,
  rate: () => clock.rate, // keyframe spacing (F047)
});
view.onFrame(satellites.step); // keyframe blending (F047)
const groupPicker = toolbar.addColourMenu('satellites', 'Satellite group', SATELLITE_GROUPS, satGroup, (id) => {
  satGroup = id as SatelliteGroupId;
  saveGroup(satGroup, localStorage);
  hideCard();
  if (shown.satellites) void satellites.show(satGroup);
}, 300);

// ---- hover identification (F017) ----
const card = createObjectCard($('objectCard'));
for (const { src } of Object.values(CARD_ICONS)) new Image().src = src; // preload the card pictures (F030)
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
    if (!layer.points.visible || layer.dropping()) continue; // no card with a wrong height (F045)
    const { positions, count } = layer.drawn();
    if (screenXY.length < count * 2) screenXY = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      tmp.set(positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!);
      const hidden = shown.earthSkin && isBehindEarth(camera.position, tmp);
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
  const at = new Float32Array(positions.subarray(best.i * 3, best.i * 3 + 3));
  highlight.update(at, 1);
  const nowAltitudeKm = altitudeFromDisplayRadius(Math.hypot(at[0]!, at[1]!, at[2]!)); // F021
  highlight.points.visible = true;
  card.show({ ...obj, nowAltitudeKm }, pointer);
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

// ---- altitude rings at the globe's edge (F021) ----
const altitudeRings = createAltitudeRings(scene, $('altLabels'), {
  ring: cssVar('--muted') || '#a3a6b0',
  iss: cssVar('--accent') || '#f5a524',
});
view.onFrame(() => {
  if (!shown.altitude) return;
  const c = view.renderer.domElement;
  altitudeRings.update(camera, ringsFor(to?.alt ?? 420, shown.satellites), { width: c.clientWidth, height: c.clientHeight });
});

// ---- time zones (F027) ----
const timeZones = createTimeZones(scene, $('tzLabels'), cssVar('--muted') || '#a3a6b0', {
  busy: (on) => toolbar.setBusy('timeZones', on),
  error: (m) => toolbar.setError('timeZones', m),
});
view.onFrame(() => {
  if (!shown.timeZones) return;
  const c = view.renderer.domElement;
  timeZones.update(camera, appDate(), { width: c.clientWidth, height: c.clientHeight });
});

// ---- apply layer toggles ----
const compactNote = $('compactNote');
function applyLayers() {
  shown = effectiveLayers(layers, compact, compactOn);
  toolbar.render(shown);
  const noteOn = compact && HEAVY_LAYERS.some((k) => !shown[k]);
  compactNote.hidden = !noteOn;
  compactNote.textContent = noteOn ? 'Heavy layers start off on small screens.' : '';
  view.setEarthSkin(shown.earthSkin);
  graphicsPicker.setVisible(shown.earthSkin);
  applyGraphics();
  marker.visible = shown.iss && to !== null;
  spacewalk.group.visible = shown.spacewalk && shown.iss && to !== null;
  paths.group.visible = shown.orbits;
  $('astros').hidden = !shown.astronauts;
  debrisPicker.setVisible(shown.debris);
  if (shown.debris) void debris.show('debris');
  else debris.hide();
  groupPicker.setVisible(shown.satellites);
  if (shown.satellites) void satellites.show(satGroup);
  else satellites.hide();
  hideCard();
  sky.group.visible = shown.sky;
  altitudeRings.setVisible(shown.altitude);
  void timeZones.setVisible(shown.timeZones);
  $('altNote').hidden = !shown.altitude;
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
    if (!cameraMoved && !following && !tween && !locked) {
      camera.position.setLength(defaultCameraDistance(camera.aspect)); // keep the direction, refit
    }
  }, 150);
}
window.addEventListener('resize', onViewportChange);
window.addEventListener('orientationchange', onViewportChange);
