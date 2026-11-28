import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Tactile, toneColors } from '@/components/tactile';
import { Fonts, FontSize, MinTouchTarget, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<ComponentProps<typeof Tactile>, 'children' | 'tone'> & {
  label: string;
  /** One primary action per screen; the others are secondary. `danger` confirms a deletion. */
  kind?: 'primary' | 'secondary' | 'danger';
};

const tones = { primary: 'ink', secondary: 'neutral', danger: 'danger' } as const;

/**
 * A full-width button on a lip, with its pressed, focus, disabled and loading states.
 * Inside `<Link asChild>` it receives role "link" and an href, so it navigates like a link.
 */
export function ActionButton({ label, kind = 'primary', style, ...rest }: Props) {
  const theme = useTheme();
  const tone = tones[kind];

  return (
    <Tactile tone={tone} style={[styles.button, style]} {...rest}>
      <Text style={[styles.label, { color: toneColors(theme, tone).content }]}>{label}</Text>
    </Tactile>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MinTouchTarget,
    borderRadius: Radius.control,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: FontSize.body,
    lineHeight: 24,
    textAlign: 'center',
  },
});
