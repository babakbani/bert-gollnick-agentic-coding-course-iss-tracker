import { describe, it, expect } from 'vitest';
import { loadSpinPaused, saveSpinPaused, shouldSpin } from './spin';

const none = { paused: false, userMoved: false, following: false, locked: false, tweening: false };
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('shouldSpin (F028)', () => {
  it('spins when nothing stops it', () => {
    expect(shouldSpin(none)).toBe(true);
  });
  it('does not spin when paused', () => {
    expect(shouldSpin({ ...none, paused: true })).toBe(false);
  });
  it.each(['userMoved', 'following', 'locked', 'tweening'] as const)('does not spin when %s', (flag) => {
    expect(shouldSpin({ ...none, [flag]: true })).toBe(false);
  });
});

describe('spin pause storage (F028)', () => {
  it('round-trips the paused choice', () => {
    const s = memory();
    saveSpinPaused(s, true);
    expect(loadSpinPaused(s)).toBe(true);
  });
  it('treats missing or invalid data as not paused', () => {
    expect(loadSpinPaused(memory())).toBe(false);
    const s = memory();
    s.setItem('iss-tracker.spinPaused', '{oops');
    expect(loadSpinPaused(s)).toBe(false);
  });
});
