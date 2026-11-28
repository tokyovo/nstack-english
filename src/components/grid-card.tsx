import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ViewProps } from 'react-native';

import { Border, GridCell, Radius, Space, type HueName } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Size = { width: number; height: number };

function offsets(length: number): number[] {
  return Array.from({ length: Math.floor(length / GridCell) }, (_, index) => (index + 1) * GridCell);
}

/** The "vở ô ly" signature: a card on a faint squared notebook grid, for English being taught. */
type Props = ViewProps & {
  /** Tints the card and its squares in a colour (the lesson's); neutral surface and lines without. */
  hue?: HueName;
};

export function GridCard({ hue, style, children, ...rest }: Props) {
  const theme = useTheme();
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  }

  const line = { backgroundColor: hue ? theme[hue].base : theme.line };
  const face = hue
    ? { backgroundColor: theme[hue].tint, borderColor: theme[hue].tint }
    : { backgroundColor: theme.surface, borderColor: theme.line };

  return (
    <View
      style={[styles.card, face, style]}
      onLayout={onLayout}
      {...rest}>
      <View style={[styles.grid, hue && styles.tintedGrid]} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        {offsets(size.width).map((left) => (
          <View key={`v${left}`} style={[styles.vertical, line, { left }]} />
        ))}
        {offsets(size.height).map((top) => (
          <View key={`h${top}`} style={[styles.horizontal, line, { top }]} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: Border,
    borderRadius: Radius.card,
    overflow: 'hidden',
    padding: Space.xxl,
    gap: Space.sm,
  },
  grid: {
    ...StyleSheet.absoluteFill,
    opacity: 0.5,
  },
  // Squares in the full colour would compete with the word; a fifth of it reads as a notebook.
  tintedGrid: { opacity: 0.2 },
  vertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: Border,
  },
  horizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: Border,
  },
});
