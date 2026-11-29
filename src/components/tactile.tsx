import { useState, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableInstance,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Border, Lip, type HueName, type ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A coloured fill with white content, or a neutral surface with text-coloured content. */
export type Tone = HueName | 'neutral';

export function toneColors(theme: ThemeColors, tone: Tone) {
  if (tone === 'neutral') return { face: theme.surface, lip: theme.line, content: theme.text };
  return { face: theme[tone].fill, lip: theme[tone].lip, content: theme.onFill };
}

type Props = Omit<PressableProps, 'style' | 'children'> & {
  tone?: Tone;
  /** Busy: shows a spinner and ignores presses, keeping its colour even when also disabled. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  ref?: Ref<PressableInstance>;
};

/** On web, focus from a click is not focus-visible; native focus only comes from a keyboard or reader. */
function isFocusVisible(target: unknown): boolean {
  if (typeof target === 'object' && target !== null && 'matches' in target && typeof target.matches === 'function') {
    return Boolean(target.matches(':focus-visible'));
  }
  return true;
}

/**
 * The pressable button or card of design.md: a face on a 4 px lip that collapses while pressed
 * (the face moves down, the layout stays), with hover, focus-visible, disabled and loading states.
 * A neutral card is also outlined in its lip colour.
 * The style is one flat object because Link's asChild on web drops style functions.
 */
export function Tactile({
  tone = 'ink',
  loading = false,
  disabled,
  style,
  children,
  role = 'button',
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const colors = toneColors(theme, tone);
  const inert = Boolean(disabled) || loading;
  const sunk = pressed && !inert;
  // A neutral face is the surface colour, so it needs an outline to show on a white surface.
  const outline = tone === 'neutral' ? Border : 0;

  return (
    <Pressable
      role={role}
      accessibilityRole={role === 'link' ? 'link' : 'button'}
      aria-disabled={inert || undefined}
      aria-busy={loading || undefined}
      accessibilityState={{ disabled: inert, busy: loading }}
      disabled={inert}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      onHoverIn={(event) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      onFocus={(event) => {
        setFocusVisible(isFocusVisible(event?.target));
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocusVisible(false);
        onBlur?.(event);
      }}
      style={StyleSheet.flatten([
        {
          backgroundColor: tone === 'neutral' && hovered && !inert ? theme.ink.tint : colors.face,
          borderColor: colors.lip,
          borderWidth: outline,
          borderBottomColor: colors.lip,
          borderBottomWidth: sunk ? outline : Lip,
          marginTop: sunk ? Lip - outline : 0,
          opacity: disabled && !loading ? 0.45 : 1,
        },
        focusVisible && [styles.focus, { outlineColor: theme.ink.base }],
        style,
      ])}
      {...rest}>
      {children}
      {loading && <ActivityIndicator testID="tactile-loading" color={colors.content} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  focus: {
    outlineStyle: 'solid',
    outlineWidth: 2,
    outlineOffset: 2,
  },
});
