// Pure helpers for the Quiet Glass design tokens (F012). No DOM, so they run in Node tests.

/** Custom properties (`--name: value`) found anywhere in `cssText`. */
export function parseCssVars(cssText: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const m of cssText.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) vars[m[1]!] = m[2]!.trim();
  return vars;
}

/** WCAG relative luminance of a #rrggbb or #rgb colour. */
function luminance(hex: string): number {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`not a hex colour: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** The solid #rrggbb a colour written as `rgb(r g b / a)` shows over a solid `underHex` (F032). */
export function blend(rgba: string, underHex: string): string {
  const m = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/.exec(rgba.trim());
  const u = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(underHex.trim());
  if (!m || !u) throw new Error(`cannot blend ${rgba} over ${underHex}`);
  const a = Number(m[4]);
  return (
    '#' +
    [1, 2, 3]
      .map((i) => Math.round(a * Number(m[i]) + (1 - a) * parseInt(u[i]!, 16)))
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}
