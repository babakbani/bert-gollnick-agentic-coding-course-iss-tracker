// Header layout (F034): does the centred toolbar fit beside the title and its status text? Pure.

/** True when the centred toolbar would start less than `gap` px right of the title's right edge. */
export function toolbarNeedsOwnRow(viewportWidth: number, toolbarWidth: number, titleRight: number, gap = 16): boolean {
  return (viewportWidth - toolbarWidth) / 2 < titleRight + gap;
}
