// When the view turns with the Earth (F028). Pure, so the rule lives in one tested place.
export interface SpinState {
  paused: boolean; // the user pressed P or the pause button
  userMoved: boolean; // dragged or used camera keys since the last reset
  following: boolean; // F follow mode
  locked: boolean; // L lock view (F025)
  tweening: boolean; // R reset glide (F022)
}

export const shouldSpin = (s: SpinState): boolean => !(s.paused || s.userMoved || s.following || s.locked || s.tweening);

const KEY = 'iss-tracker.spinPaused';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function loadSpinPaused(storage: Storage): boolean {
  try {
    return JSON.parse(storage.getItem(KEY) ?? 'false') === true;
  } catch {
    return false;
  }
}

export function saveSpinPaused(storage: Storage, paused: boolean): void {
  try {
    storage.setItem(KEY, JSON.stringify(paused));
  } catch {
    // storage full or blocked: the choice just is not remembered
  }
}
