// Debris dot size in pixels by radar size band (F020). Pure, no three.js.
import type { RcsBand } from '../identify';

const SIZES: Record<RcsBand, number> = { small: 2, medium: 3, large: 4.5 };
const UNKNOWN = 2.5; // the size every dot had before F020

export const dotSizeFor = (band: RcsBand | null): number => (band ? SIZES[band] : UNKNOWN);
