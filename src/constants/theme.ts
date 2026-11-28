// Design tokens from .nstack/design.md. Components use these, never raw values.

import type { Track } from '@/content/schema';

/**
 * One colour family. `base` fills pictures, tiles and bars; `tint` is its pale background;
 * `text` is the shade that carries text on surfaces and on the tint; `fill` is the face of a
 * control with white text on it and `lip` the 4 px edge under that face.
 */
export type Hue = {
  base: string;
  deep: string;
  tint: string;
  text: string;
  fill: string;
  lip: string;
};

export const Hues = ['ink', 'lotus', 'ocean', 'mango', 'success', 'danger'] as const;
export type HueName = (typeof Hues)[number];

type Palette = {
  background: string;
  surface: string;
  raised: string;
  text: string;
  muted: string;
  line: string;
  /** Text and icons on a `fill`. */
  onFill: string;
  shadow: string;
} & Record<HueName, Hue>;

// White text sits only on fills of at least 4.5:1, so every fill but ink's is the -deep value,
// with a darker lip under it. Dark mode keeps the light fills and lips (same contrast).
const fills: Record<HueName, Pick<Hue, 'fill' | 'lip'>> = {
  ink: { fill: '#5B3FA8', lip: '#432C85' },
  lotus: { fill: '#A82E5A', lip: '#7E2344' },
  ocean: { fill: '#1F4FA6', lip: '#173B7D' },
  mango: { fill: '#A65A00', lip: '#7D4400' },
  success: { fill: '#15773F', lip: '#10592F' },
  danger: { fill: '#A82424', lip: '#7E1B1B' },
};

const light = {
  background: '#F5F6FA',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  text: '#1A2233',
  muted: '#5B6478',
  line: '#DDE1EA',
  onFill: '#FFFFFF',
  shadow: 'rgba(26, 34, 51, 0.12)',
  ink: { base: '#5B3FA8', deep: '#432C85', tint: '#EEE9FA', text: '#5B3FA8', ...fills.ink },
  lotus: { base: '#D9467A', deep: '#A82E5A', tint: '#FDE8F0', text: '#A82E5A', ...fills.lotus },
  ocean: { base: '#2F6FDB', deep: '#1F4FA6', tint: '#E4EEFC', text: '#1F4FA6', ...fills.ocean },
  // Mango itself never carries text.
  mango: { base: '#F59A12', deep: '#A65A00', tint: '#FFF1D9', text: '#A65A00', ...fills.mango },
  success: { base: '#1F9D55', deep: '#15773F', tint: '#E2F6EA', text: '#15773F', ...fills.success },
  danger: { base: '#D93636', deep: '#A82424', tint: '#FDE6E6', text: '#A82424', ...fills.danger },
} as const satisfies Palette;

// Dark tints are 18% of the dark base over the dark surface #1A1F2B.
const dark = {
  background: '#10131A',
  surface: '#1A1F2B',
  raised: '#222838',
  text: '#EDF0F7',
  muted: '#A4ACBD',
  line: '#2E3546',
  onFill: '#FFFFFF',
  shadow: 'rgba(0, 0, 0, 0.4)',
  ink: { base: '#B9A6F2', deep: '#432C85', tint: '#37374F', text: '#B9A6F2', ...fills.ink },
  lotus: { base: '#F07BA5', deep: '#A82E5A', tint: '#413041', text: '#F07BA5', ...fills.lotus },
  ocean: { base: '#7FA8F5', deep: '#1F4FA6', tint: '#2C384F', text: '#7FA8F5', ...fills.ocean },
  mango: { base: '#FFB84D', deep: '#A65A00', tint: '#433B31', text: '#FFB84D', ...fills.mango },
  success: { base: '#5FD394', deep: '#15773F', tint: '#263F3E', text: '#5FD394', ...fills.success },
  danger: { base: '#F28B8B', deep: '#A82424', tint: '#41323C', text: '#F28B8B', ...fills.danger },
} as const satisfies Palette;

export const Colors: { light: Palette; dark: Palette } = { light, dark };

export type ThemeColors = Palette;

/** The colour of each track: its header band, icon tile, progress bar and lesson button. */
export const Tracks: Record<Track, HueName> = { everyday: 'lotus', work: 'ocean', kids: 'mango' };

const neutrals = ['background', 'surface', 'raised', 'text', 'muted', 'line', 'onFill'] as const;
const hueKeys = ['base', 'deep', 'tint', 'text', 'fill', 'lip'] as const satisfies readonly (keyof Hue)[];
export type ColorPath = (typeof neutrals)[number] | `${HueName}.${keyof Hue}`;

export function colorAt(palette: Palette, path: ColorPath): string {
  const [name, key] = path.split('.');
  const neutral = neutrals.find((candidate) => candidate === name);
  if (neutral) return palette[neutral];
  const hue = Hues.find((candidate) => candidate === name);
  const hueKey = hueKeys.find((candidate) => candidate === key);
  if (hue && hueKey) return palette[hue][hueKey];
  throw new Error(`No colour at ${path}`);
}

/**
 * Every text/background pairing components may use; theme.test.ts checks each in light and
 * dark: `text` 4.5:1, `large` text 3:1, `edge` (focus ring, input border) 3:1.
 */
export type Pairing = { fg: ColorPath; bg: ColorPath; use: 'text' | 'large' | 'edge' };

const grounds = ['background', 'surface', 'raised'] as const;

export const Pairings: readonly Pairing[] = [
  ...grounds.flatMap((bg): Pairing[] => [
    { fg: 'text', bg, use: 'text' },
    { fg: 'muted', bg, use: 'text' },
    { fg: 'ink.base', bg, use: 'edge' },
    ...Hues.map((hue): Pairing => ({ fg: `${hue}.text`, bg, use: 'text' })),
  ]),
  { fg: 'muted', bg: 'surface', use: 'edge' },
  ...Hues.flatMap((hue): Pairing[] => [
    { fg: 'onFill', bg: `${hue}.fill`, use: 'text' },
    { fg: `${hue}.text`, bg: `${hue}.tint`, use: 'text' },
    { fg: 'text', bg: `${hue}.tint`, use: 'text' },
  ]),
];

/** Be Vietnam Pro, one family name per loaded weight (Android ignores fontWeight on custom fonts). */
export const Fonts = {
  regular: 'BeVietnamPro_400Regular',
  semiBold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
  extraBold: 'BeVietnamPro_800ExtraBold',
} as const;

/** Type scale, ratio 1.2 from 16 px; `word` is the English word on a card, `result` the big number. */
export const FontSize = {
  small: 13.3,
  body: 16,
  large: 19.2,
  h3: 23,
  h2: 27.6,
  title: 33.2,
  word: 40,
  result: 56,
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = { control: 14, card: 20, pill: 999 } as const;

export const Border = 1;

/** The bottom edge of a pressable button or card; it collapses to 0 while pressed. */
export const Lip = 4;

/** Sheets and dialogs: shadow 0 8 24 in the palette's `shadow` colour. */
export const Elevation = { offset: { width: 0, height: 8 }, radius: 24, android: 8 } as const;

/** Side of one square of the "vở ô ly" notebook grid. */
export const GridCell = 16;

export const MinTouchTarget = 48;

/** Web shows the app as a centred column: 480 px for lessons and forms, 640 px for home and track. */
export const MaxContentWidth = { narrow: 480, wide: 640 } as const;
