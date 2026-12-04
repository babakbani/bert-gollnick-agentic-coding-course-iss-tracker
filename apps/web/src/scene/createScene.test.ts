import { describe, it, expect, vi } from 'vitest';
import { PerspectiveCamera } from 'three';
import { resize } from './createScene';

describe('resize', () => {
  it('updates the camera aspect and the renderer size', () => {
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    const renderer = { setSize: vi.fn() };
    resize(camera, renderer, 1600, 900);
    expect(camera.aspect).toBeCloseTo(1.777778, 5);
    expect(renderer.setSize).toHaveBeenCalledWith(1600, 900);
  });
});
