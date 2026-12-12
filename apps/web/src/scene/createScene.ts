import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Light,
  type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createStarfield } from './starfield';
import { createAtmosphere, type AtmosphereHandle } from './atmosphere';
import { MAX_DISTANCE, MIN_DISTANCE } from '../controls';
import { isCompact, pixelRatioFor } from '../viewport';

export const EARTH_TEXTURE_URL = '/textures/earth_blue_marble.jpg';
const WIREFRAME_COLOR = 0x2563eb;
const FALLBACK_GLOBE_COLOR = 0x1e3a8a; // plain ocean blue if the texture fails

export const DEFAULT_CAMERA_POSITION = { x: 4, y: 1, z: 0 }; // looking at lat 0 / lon 0

export interface SceneHandle {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  controls: OrbitControls;
  globe: Mesh;
  ambient: AmbientLight;
  sun: DirectionalLight;
  /** Atmosphere glow and twilight edge, set by the Graphics menu (F046). */
  atmosphere: AtmosphereHandle;
  /** Show the Earth picture, or the see-through wireframe instead (F040). */
  setEarthSkin(on: boolean): void;
  /** Register a function to run every frame (before rendering). */
  onFrame(fn: (timeMs: number) => void): void;
}

/** Update the camera and renderer to the container size. */
export function resize(
  camera: PerspectiveCamera,
  renderer: Pick<WebGLRenderer, 'setSize'>,
  width: number,
  height: number,
): void {
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

/** Globe material: the Earth texture, or a plain colour when `texture` is null. */
export function createGlobeMaterial(texture: Texture | null): MeshStandardMaterial {
  if (!texture) return new MeshStandardMaterial({ color: FALLBACK_GLOBE_COLOR, roughness: 1 });
  texture.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 });
}

/**
 * Radius-1 Earth. three.js's default sphere UVs already match geo.ts: the texture
 * centre (lon 0) lies on +X and u 0.75 (lon 90E) on -Z, so no rotation is applied.
 * The globe never rotates: the Earth stays fixed in lat/lon (see CLAUDE.md).
 */
export function createGlobe(texture: Texture | null): Mesh<SphereGeometry, MeshStandardMaterial> {
  return new Mesh(new SphereGeometry(1, 96, 64), createGlobeMaterial(texture));
}

/** The see-through globe from the first version of the project (F040). */
export function createWireframeGlobe(): Mesh<SphereGeometry, MeshStandardMaterial> {
  return new Mesh(new SphereGeometry(1, 64, 64), new MeshStandardMaterial({ color: WIREFRAME_COLOR, wireframe: true }));
}

/** One ambient light (keeps the night side faintly visible) and one directional "sun". */
export function createLights(): Light[] {
  const ambient = new AmbientLight(0xffffff, 0.35);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(5, 2, 3);
  return [ambient, sun];
}

export function createScene(container: HTMLElement): SceneHandle {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatioFor(window.devicePixelRatio, isCompact(window.innerWidth, window.innerHeight)));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 200);
  const { x, y, z } = DEFAULT_CAMERA_POSITION;
  camera.position.set(x, y, z); // Gulf of Guinea, Africa in view

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = false; // the view turns with the app clock instead (F028, main.ts)
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = MAX_DISTANCE;

  const globe = createGlobe(null);
  const wireframe = createWireframeGlobe();
  wireframe.visible = false;
  const [ambient, sun] = createLights() as [AmbientLight, DirectionalLight];
  let earthLoaded = () => {};
  const earthPicture = new Promise<void>((resolve) => (earthLoaded = resolve));
  const atmosphere = createAtmosphere({ after: earthPicture }); // city lights load after the Earth picture
  atmosphere.patchGlobe(globe.material);
  scene.add(globe, wireframe, atmosphere.mesh, createStarfield(), ambient, sun);
  const frameFns: ((t: number) => void)[] = [];

  new TextureLoader().load(
    EARTH_TEXTURE_URL,
    (texture) => {
      globe.material.dispose();
      globe.material = createGlobeMaterial(texture);
      atmosphere.patchGlobe(globe.material);
      earthLoaded();
    },
    undefined,
    (err) => {
      console.error('Earth texture failed to load; showing a plain globe.', err);
      earthLoaded();
    },
  );

  window.addEventListener('resize', () =>
    resize(camera, renderer, container.clientWidth, container.clientHeight),
  );

  renderer.setAnimationLoop((t) => {
    for (const fn of frameFns) fn(t);
    if (controls.enabled) controls.update(); // off while the ISS lock view (F025) drives the camera
    renderer.render(scene, camera);
  });

  const setEarthSkin = (on: boolean) => {
    globe.visible = on;
    wireframe.visible = !on;
  };

  return { scene, camera, renderer, controls, globe, ambient, sun, atmosphere, setEarthSkin, onFrame: (fn) => frameFns.push(fn) };
}
