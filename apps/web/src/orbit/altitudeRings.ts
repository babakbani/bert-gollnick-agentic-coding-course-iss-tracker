// Altitude rings at the globe's edge (F021). Pure maths, no three.js or DOM.

/**
 * Where a sphere of radius r, seen from distance d, appears to end: a circle in the plane
 * `offset` from the centre towards the camera. Null when the camera is on or inside the sphere.
 */
export function silhouetteCircle(r: number, d: number): { offset: number; radius: number } | null {
  if (d <= r) return null;
  return { offset: (r * r) / d, radius: r * Math.sqrt(1 - (r * r) / (d * d)) };
}

export interface Ring {
  altKm: number;
  label: string;
  iss: boolean;
}

const km = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Rings in label priority order: ISS, the main debris shells, top of LEO, then GPS and GEO. */
export function ringsFor(issAltKm: number, satellitesOn: boolean): Ring[] {
  const rings: Ring[] = [
    { altKm: issAltKm, label: `ISS ${km.format(issAltKm)} km`, iss: true },
    { altKm: 800, label: '800 km', iss: false },
    { altKm: 2000, label: '2,000 km', iss: false },
  ];
  if (satellitesOn) {
    rings.push({ altKm: 20200, label: 'GPS 20,200 km', iss: false }, { altKm: 35786, label: 'GEO 35,786 km', iss: false });
  }
  return rings;
}

/** Labels in priority order; a label closer than `minPx` to a visible earlier one is hidden. */
export function hideOverlappingLabels(labels: { x: number; y: number }[], minPx = 14): boolean[] {
  const visible: { x: number; y: number }[] = [];
  return labels.map((l) => {
    const clash = visible.some((v) => Math.hypot(v.x - l.x, v.y - l.y) < minPx);
    if (!clash) visible.push(l);
    return !clash;
  });
}
