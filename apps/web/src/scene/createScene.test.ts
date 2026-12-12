import { describe, it, expect, vi } from 'vitest';
import {
  AmbientLight,
  Color,
  DirectionalLight,
  MeshStandardMaterial,
  PerspectiveCamera,
  Texture,
} from 'three';
import { createGlobe, createLights, createWireframeGlobe, resize } from './createScene';
import { createAtmosphere } from './atmosphere';
import { ATMOSPHERE_RADIUS } from '../atmosphere';

describe('createAtmosphere (F046)', () => {
  it('is a shell of ATMOSPHERE_RADIUS that writes no depth and cannot be hit when hovering', () => {
    const { mesh } = createAtmosphere();
    mesh.geometry.computeBoundingSphere();
    expect(mesh.geometry.boundingSphere!.radius).toBeCloseTo(ATMOSPHERE_RADIUS, 5);
    expect(mesh.material.depthWrite).toBe(false);
    const hits: unknown[] = [];
    mesh.raycast({} as never, hits as never);
    expect(hits).toEqual([]);
    expect(mesh.raycast).not.toBe(Object.getPrototypeOf(mesh).raycast);
  });
});

describe('resize', () => {
  it('updates the camera aspect and the renderer size', () => {
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    const renderer = { setSize: vi.fn() };
    resize(camera, renderer, 1600, 900);
    expect(camera.aspect).toBeCloseTo(1.777778, 5);
    expect(renderer.setSize).toHaveBeenCalledWith(1600, 900);
  });
});

describe('createGlobe', () => {
  it('builds a radius-1 sphere using the given texture as its map', () => {
    const texture = new Texture();
    const globe = createGlobe(texture);
    globe.geometry.computeBoundingSphere();
    expect(globe.geometry.boundingSphere!.radius).toBeCloseTo(1, 5);
    const material = globe.material as MeshStandardMaterial;
    expect(material.map).toBe(texture);
  });

  it('falls back to a plain colour when the texture failed (null)', () => {
    const globe = createGlobe(null);
    const material = globe.material as MeshStandardMaterial;
    expect(material.map).toBeNull();
    expect(material.color.equals(new Color(0xffffff))).toBe(false);
  });

  it('maps the texture so it matches geo.ts: lat 0, lon 90E (u 0.75, v 0.5) lies on -Z', () => {
    // Equirectangular texture: u 0 is lon -180, u 0.5 is lon 0, u 0.75 is lon 90E; v 0.5 is the equator.
    const globe = createGlobe(null);
    const uv = globe.geometry.getAttribute('uv');
    const pos = globe.geometry.getAttribute('position');
    const find = (u: number, v: number) => {
      for (let i = 0; i < uv.count; i++) {
        if (Math.abs(uv.getX(i) - u) < 1e-6 && Math.abs(uv.getY(i) - v) < 1e-6) {
          return { x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i) };
        }
      }
      throw new Error(`no vertex at uv (${u}, ${v})`);
    };
    const lon90 = find(0.75, 0.5);
    expect(lon90.x).toBeCloseTo(0, 5);
    expect(lon90.y).toBeCloseTo(0, 5);
    expect(lon90.z).toBeCloseTo(-1, 5);
    const lon0 = find(0.5, 0.5);
    expect(lon0.x).toBeCloseTo(1, 5);
    expect(lon0.z).toBeCloseTo(0, 5);
  });
});

describe('createWireframeGlobe (F040)', () => {
  it('is the blue 64 x 64 wireframe the project started with', () => {
    const globe = createWireframeGlobe();
    expect(globe.material.wireframe).toBe(true);
    expect(globe.material.color.getHexString()).toBe('2563eb');
    expect(globe.geometry.parameters).toMatchObject({ radius: 1, widthSegments: 64, heightSegments: 64 });
  });
});

describe('createLights', () => {
  it('returns exactly one ambient and one directional light', () => {
    const lights = createLights();
    expect(lights.filter((l) => l instanceof AmbientLight)).toHaveLength(1);
    expect(lights.filter((l) => l instanceof DirectionalLight)).toHaveLength(1);
    expect(lights).toHaveLength(2);
  });
});
