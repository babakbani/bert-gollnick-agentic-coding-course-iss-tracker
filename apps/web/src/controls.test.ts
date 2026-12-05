import { describe, it, expect, vi } from 'vitest';
import { applyAction, clampDistance, isTypingTarget, keyToAction, type ControlTarget } from './controls';

const target = (): ControlTarget => ({
  rotateLeft: vi.fn(), rotateUp: vi.fn(), dolly: vi.fn(), toggleFollow: vi.fn(), reset: vi.fn(), toggleLock: vi.fn(), toggleSpin: vi.fn(),
});

describe('keyToAction', () => {
  it('maps arrows and WASD to orbit actions', () => {
    expect(keyToAction('ArrowLeft')).toBe('orbitLeft');
    expect(keyToAction('a')).toBe('orbitLeft');
    expect(keyToAction('D')).toBe('orbitRight');
    expect(keyToAction('ArrowUp')).toBe('orbitUp');
    expect(keyToAction('s')).toBe('orbitDown');
  });
  it('maps zoom keys', () => {
    expect(keyToAction('+')).toBe('zoomIn');
    expect(keyToAction('=')).toBe('zoomIn');
    expect(keyToAction('-')).toBe('zoomOut');
  });
  it('maps F, R and ignores others', () => {
    expect(keyToAction('f')).toBe('toggleFollow');
    expect(keyToAction('r')).toBe('reset');
    expect(keyToAction('q')).toBeNull();
  });
});

describe('applyAction', () => {
  it('zooms in with a dolly factor below 1 and out above 1', () => {
    const t = target();
    applyAction('zoomIn', t);
    applyAction('zoomOut', t);
    expect((t.dolly as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toBeLessThan(1);
    expect((t.dolly as ReturnType<typeof vi.fn>).mock.calls[1]![0]).toBeGreaterThan(1);
  });
  it('calls toggleFollow and reset', () => {
    const t = target();
    applyAction('toggleFollow', t);
    applyAction('reset', t);
    expect(t.toggleFollow).toHaveBeenCalledOnce();
    expect(t.reset).toHaveBeenCalledOnce();
  });
  it('orbits left with a positive angle and right with a negative one', () => {
    const t = target();
    applyAction('orbitLeft', t);
    applyAction('orbitRight', t);
    const calls = (t.rotateLeft as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0]![0]).toBeGreaterThan(0);
    expect(calls[1]![0]).toBeLessThan(0);
  });
});

describe('clampDistance', () => {
  it('clamps to min and max', () => {
    expect(clampDistance(0.5, 1.3, 10)).toBe(1.3);
    expect(clampDistance(50, 1.3, 10)).toBe(10);
    expect(clampDistance(4, 1.3, 10)).toBe(4);
  });
});

describe('isTypingTarget', () => {
  it('is true for inputs and textareas, false otherwise', () => {
    expect(isTypingTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isTypingTarget({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTypingTarget({ tagName: 'CANVAS' })).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('ISS lock key (F025)', () => {
  it('maps L to toggleLock and calls the target once', () => {
    expect(keyToAction('l')).toBe('toggleLock');
    expect(keyToAction('L')).toBe('toggleLock');
    const t = target();
    applyAction('toggleLock', t);
    expect(t.toggleLock).toHaveBeenCalledOnce();
  });
  it('regression: F still follows and R still resets', () => {
    expect(keyToAction('f')).toBe('toggleFollow');
    expect(keyToAction('r')).toBe('reset');
  });
});

describe('pause key (F028)', () => {
  it('maps P to toggleSpin and calls the target once', () => {
    expect(keyToAction('p')).toBe('toggleSpin');
    expect(keyToAction('P')).toBe('toggleSpin');
    const t = target();
    applyAction('toggleSpin', t);
    expect(t.toggleSpin).toHaveBeenCalledOnce();
    expect(keyToAction('r')).toBe('reset');
  });
});
