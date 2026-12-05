// Keyboard control logic, free of three.js so it can be unit tested with a fake target.

export type ControlAction =
  | 'orbitLeft' | 'orbitRight' | 'orbitUp' | 'orbitDown'
  | 'zoomIn' | 'zoomOut' | 'toggleFollow' | 'reset' | 'toggleLock' | 'toggleSpin';

export interface ControlTarget {
  rotateLeft(angleRad: number): void;
  rotateUp(angleRad: number): void;
  dolly(factor: number): void; // < 1 moves closer
  toggleFollow(): void;
  reset(): void;
  toggleLock(): void; // F025: ride along with the ISS
  toggleSpin(): void; // F028: pause or resume the Earth's turn
}

export const MIN_DISTANCE = 1.3;
export const MAX_DISTANCE = 10;
const ORBIT_STEP = Math.PI / 36; // 5 degrees
const ZOOM_STEP = 0.9;

const KEYS: Record<string, ControlAction> = {
  arrowleft: 'orbitLeft', a: 'orbitLeft',
  arrowright: 'orbitRight', d: 'orbitRight',
  arrowup: 'orbitUp', w: 'orbitUp',
  arrowdown: 'orbitDown', s: 'orbitDown',
  '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut',
  f: 'toggleFollow', r: 'reset', l: 'toggleLock', p: 'toggleSpin',
};

export const keyToAction = (key: string): ControlAction | null => KEYS[key.toLowerCase()] ?? null;

export function applyAction(action: ControlAction, t: ControlTarget): void {
  switch (action) {
    case 'orbitLeft': return t.rotateLeft(ORBIT_STEP);
    case 'orbitRight': return t.rotateLeft(-ORBIT_STEP);
    case 'orbitUp': return t.rotateUp(ORBIT_STEP);
    case 'orbitDown': return t.rotateUp(-ORBIT_STEP);
    case 'zoomIn': return t.dolly(ZOOM_STEP);
    case 'zoomOut': return t.dolly(1 / ZOOM_STEP);
    case 'toggleFollow': return t.toggleFollow();
    case 'reset': return t.reset();
    case 'toggleLock': return t.toggleLock();
    case 'toggleSpin': return t.toggleSpin();
  }
}

export const clampDistance = (d: number, min = MIN_DISTANCE, max = MAX_DISTANCE): number =>
  Math.min(max, Math.max(min, d));

/** True when a key press is aimed at a text field and must not move the camera. */
export function isTypingTarget(el: { tagName?: string; isContentEditable?: boolean } | null): boolean {
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable === true;
}
