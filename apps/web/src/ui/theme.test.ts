import { describe, it, expect } from 'vitest';
import { blend, contrastRatio, parseCssVars } from './theme';
import styleCss from '../style.css?raw';
import indexHtml from '../../index.html?raw';

// Font files present in public/fonts (keys only; the files are never loaded).
const fontFiles = Object.keys(import.meta.glob('../../public/fonts/*.woff2')).map((p) =>
  p.replace('../../public', ''),
);

describe('contrastRatio (WCAG)', () => {
  it('is 21 for white on black', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 2);
  });
  it('is 4.48 for #777777 on white', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

describe('parseCssVars', () => {
  it('reads custom properties from a :root block', () => {
    expect(parseCssVars(':root { --accent: #f5a524; --bg:#0b0c10 }')).toEqual({
      '--accent': '#f5a524',
      '--bg': '#0b0c10',
    });
  });
  it('returns {} for empty text', () => {
    expect(parseCssVars('')).toEqual({});
  });
});

describe('style.css (Quiet Glass tokens)', () => {
  const vars = parseCssVars(styleCss);

  it('defines the accent and background tokens', () => {
    expect(vars['--accent']).toBe('#f5a524');
    expect(vars['--bg']).toBe('#0b0c10');
  });

  it('gives text and muted text at least 4.5:1 contrast on the background', () => {
    expect(contrastRatio(vars['--text']!, vars['--bg']!)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(vars['--muted']!, vars['--bg']!)).toBeGreaterThanOrEqual(4.5);
  });

  it('never loads Google Fonts', () => {
    for (const text of [styleCss, indexHtml]) {
      expect(text).not.toContain('fonts.googleapis.com');
      expect(text).not.toContain('fonts.gstatic.com');
    }
  });

  it('self-hosts Inter as woff2 files that exist in public/fonts', () => {
    expect(styleCss).toMatch(/@font-face/);
    const urls = [...styleCss.matchAll(/url\(["']?(\/fonts\/[^"')]+)["']?\)/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.endsWith('.woff2')).toBe(true);
      expect(fontFiles).toContain(url);
    }
  });

  it('has a phone layout media query', () => {
    expect(styleCss).toMatch(/@media \(max-width: 640px\)/);
  });

  it('has no colour literals outside the :root token block', () => {
    const outside = styleCss.replace(/:root\s*\{[^}]*\}/, '');
    expect(outside).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
});

describe('readable hover card (F032)', () => {
  const vars = parseCssVars(styleCss);

  it('blends a see-through colour onto what is behind it (hand-computed)', () => {
    expect(blend('rgb(11 12 16 / 0.7)', '#ffffff')).toBe('#545558');
    expect(blend('rgb(11 12 16 / 0.7)', '#000000')).toBe('#08080b');
    expect(blend('rgb(255 255 255 / 0.06)', '#000000')).toBe('#0f0f0f');
  });
  it('defines the card background token', () => {
    expect(vars['--card']).toBe('rgb(11 12 16 / 0.7)');
  });
  it('regression: card text keeps 4.5:1 contrast even over pure white', () => {
    expect(vars['--card']).toBeDefined();
    expect(contrastRatio(vars['--text']!, blend(vars['--card']!, '#ffffff'))).toBeGreaterThanOrEqual(4.5);
  });
  it('uses the card background and light text on the hover card', () => {
    const rule = /#objectCard\s*\{([^}]*)\}/.exec(styleCss)?.[1] ?? '';
    expect(rule).toMatch(/background:\s*var\(--card\)/);
    expect(rule).toMatch(/color:\s*var\(--text\)/);
  });
});

describe('toolbar on its own row (F034)', () => {
  it('moves the toolbar and the notice down with body.toolbar-below', () => {
    expect(styleCss).toMatch(/body\.toolbar-below #toolbar\s*\{[^}]*top:\s*64px/);
    expect(styleCss).toMatch(/body\.toolbar-below #notice\s*\{[^}]*top:\s*124px/);
  });
});

describe('debris cloud colours (F037)', () => {
  const vars = parseCssVars(styleCss);

  it.each([
    ['--debris', '#e0705f'],
    ['--debris-cosmos-2251', '#f08bd0'],
    ['--debris-iridium-33', '#7ddc8a'],
    ['--debris-cosmos-1408', '#b79bff'],
  ])('defines %s as %s, readable on the background', (token, hex) => {
    expect(vars[token]).toBe(hex);
    expect(contrastRatio(hex, vars['--bg']!)).toBeGreaterThanOrEqual(3);
  });
});

describe('satellite colours (F038)', () => {
  const vars = parseCssVars(styleCss);

  it.each([
    ['--satellite', '#7ab8ff'],
    ['--satellite-starlink', '#b8b6b1'],
    ['--satellite-oneweb', '#2fe0e6'],
    ['--satellite-gps', '#ffe14d'],
  ])('defines %s as %s, readable and not a debris or ISS colour', (token, hex) => {
    expect(vars[token]).toBe(hex);
    expect(contrastRatio(hex, vars['--bg']!)).toBeGreaterThanOrEqual(3);
    expect(['#e0705f', '#f08bd0', '#7ddc8a', '#b79bff', '#f5a524']).not.toContain(vars[token]);
  });
});
