import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface SceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  globe: THREE.Mesh;
}

/** Update the camera and renderer to the container size. Exported for tests. */
export function resize(
  camera: THREE.PerspectiveCamera,
  renderer: Pick<THREE.WebGLRenderer, 'setSize'>,
  width: number,
  height: number,
): void {
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

// Placeholder scene: a lit wireframe globe with orbit controls. F001 replaces it.
export function createScene(container: HTMLElement): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.1,
    100,
  );
  camera.position.set(0, 0, 4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 64),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, wireframe: true }),
  );
  scene.add(globe);
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(5, 3, 5);
  scene.add(sun);

  window.addEventListener('resize', () =>
    resize(camera, renderer, container.clientWidth, container.clientHeight),
  );

  renderer.setAnimationLoop(() => {
    globe.rotation.y += 0.001;
    controls.update();
    renderer.render(scene, camera);
  });

  return { scene, camera, renderer, globe };
}
