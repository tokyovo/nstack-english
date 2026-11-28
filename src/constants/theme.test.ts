import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { Colors, Hues, Pairings, Tracks, colorAt, type Pairing } from '@/constants/theme';

/** WCAG 2 contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const minimum: Record<Pairing['use'], number> = { text: 4.5, large: 3, edge: 3 };

describe('contrast()', () => {
  it('matches the WCAG worked values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    // design.md: mango-deep text on mango-tint is 4.61:1.
    expect(contrast('#A65A00', '#FFF1D9')).toBeCloseTo(4.61, 2);
  });
});

describe('design tokens', () => {
  it('match design.md in light mode', () => {
    const light = Colors.light;
    expect([light.background, light.surface, light.raised, light.text, light.muted, light.line]).toEqual([
      '#F5F6FA',
      '#FFFFFF',
      '#FFFFFF',
      '#1A2233',
      '#5B6478',
      '#DDE1EA',
    ]);
    expect([light.ink.base, light.ink.deep, light.ink.tint]).toEqual(['#5B3FA8', '#432C85', '#EEE9FA']);
    expect([light.lotus.base, light.lotus.deep, light.lotus.tint]).toEqual(['#D9467A', '#A82E5A', '#FDE8F0']);
    expect([light.ocean.base, light.ocean.deep, light.ocean.tint]).toEqual(['#2F6FDB', '#1F4FA6', '#E4EEFC']);
    expect([light.mango.base, light.mango.deep, light.mango.tint]).toEqual(['#F59A12', '#A65A00', '#FFF1D9']);
    expect([light.success.base, light.success.deep, light.success.tint]).toEqual(['#1F9D55', '#15773F', '#E2F6EA']);
    expect([light.danger.base, light.danger.deep, light.danger.tint]).toEqual(['#D93636', '#A82424', '#FDE6E6']);
  });

  it('match design.md in dark mode, with fills and lips kept from light', () => {
    const dark = Colors.dark;
    expect([dark.background, dark.surface, dark.raised, dark.text, dark.muted, dark.line]).toEqual([
      '#10131A',
      '#1A1F2B',
      '#222838',
      '#EDF0F7',
      '#A4ACBD',
      '#2E3546',
    ]);
    expect(Hues.map((hue) => dark[hue].base)).toEqual(['#B9A6F2', '#F07BA5', '#7FA8F5', '#FFB84D', '#5FD394', '#F28B8B']);
    for (const hue of Hues) {
      expect([dark[hue].fill, dark[hue].lip]).toEqual([Colors.light[hue].fill, Colors.light[hue].lip]);
    }
    // 18% of the dark base over the dark surface #1A1F2B.
    expect(dark.lotus.tint).toBe('#413041');
    expect(dark.mango.tint).toBe('#433B31');
  });

  it('gives each track its own colour', () => {
    expect(Tracks).toEqual({ everyday: 'lotus', work: 'ocean', kids: 'mango' });
  });

  it('never puts text on mango itself', () => {
    const onMango = Pairings.filter((pair) => pair.use !== 'edge' && [pair.fg, pair.bg].includes('mango.base'));
    expect(onMango).toEqual([]);
  });

  it.each(['light', 'dark'] as const)('every pairing components use is readable in %s mode', (scheme) => {
    const failures = Pairings.map((pair) => {
      const ratio = contrast(colorAt(Colors[scheme], pair.fg), colorAt(Colors[scheme], pair.bg));
      return { ...pair, ratio: Math.round(ratio * 100) / 100 };
    }).filter((pair) => pair.ratio < minimum[pair.use]);
    expect(failures).toEqual([]);
  });

  it('lists white text on every coloured fill and coloured text on every tint', () => {
    for (const hue of Hues) {
      expect(Pairings).toContainEqual({ fg: 'onFill', bg: `${hue}.fill`, use: 'text' });
      expect(Pairings).toContainEqual({ fg: `${hue}.text`, bg: `${hue}.tint`, use: 'text' });
    }
  });
});

describe('components use tokens only', () => {
  const root = join(__dirname, '..');
  // theme.ts holds the colours; this test states them as expected values.
  const allowed = new Set(['constants/theme.ts', 'constants/theme.test.ts']);
  const literal = /#[0-9A-Fa-f]{3}(?:[0-9A-Fa-f]{3})?\b|\brgba?\(/g;

  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sources(path);
      return /\.tsx?$/.test(entry.name) ? [path] : [];
    });
  }

  it('finds no hex, rgb() or rgba() colour outside theme.ts', () => {
    const found = sources(root)
      .map((path) => relative(root, path))
      .filter((path) => !allowed.has(path))
      .flatMap((path) => (readFileSync(join(root, path), 'utf8').match(literal) ?? []).map((hit) => `${path}: ${hit}`));
    expect(found).toEqual([]);
  });

  it('would catch a raw colour', () => {
    expect("color: '#5B3FA8', shadow: 'rgba(0,0,0,0.1)', short: '#fff'".match(literal)).toEqual([
      '#5B3FA8',
      'rgba(',
      '#fff',
    ]);
  });
});
