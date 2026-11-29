import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Border, Fonts, FontSize, MinTouchTarget, Radius, Space, type ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<TextInputProps, 'style' | 'accessibilityLabel' | 'aria-label'> & {
  /** Visible above the input and its accessible name. */
  label: string;
  /** Short help under the label, such as a password rule. */
  hint?: string;
  /** Shown under the input in the danger colour; the input is then marked invalid. */
  error?: string;
  /** The input's id; its error text gets `<nativeID>-error`, its hint `<nativeID>-hint`. */
  nativeID: string;
};

/** A labelled text input with its hint and error next to it, drawn from the tokens. */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { label, hint, error, nativeID, onFocus, onBlur, ...rest },
  ref
) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const hintId = `${nativeID}-hint`;
  const errorId = `${nativeID}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <View style={styles.field}>
      <ThemedText type="label">
        {label}
      </ThemedText>
      {hint && (
        <ThemedText type="meta" nativeID={hintId}>
          {hint}
        </ThemedText>
      )}
      <TextInput
        ref={ref}
        nativeID={nativeID}
        accessibilityLabel={label}
        aria-label={label}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        placeholderTextColor={theme.muted}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={inputStyle(theme, { focused, error: Boolean(error) })}
        {...rest}
      />
      {error && (
        <ThemedText nativeID={errorId} style={{ color: theme.danger.text }}>
          {error}
        </ThemedText>
      )}
    </View>
  );
});

/**
 * A text input drawn from the tokens. Its one focus indication is a 2 px border in Tactile's focus
 * colour (danger while in error); the browser's own outline is off so it does not draw a second ring.
 */
export function inputStyle(theme: ThemeColors, { focused, error = false }: { focused: boolean; error?: boolean }) {
  return [
    styles.input,
    {
      color: theme.text,
      backgroundColor: theme.surface,
      borderColor: error ? theme.danger.text : focused ? theme.ink.base : theme.muted,
      borderWidth: focused || error ? 2 : Border,
    },
  ];
}

const styles = StyleSheet.create({
  field: { gap: Space.sm },
  input: {
    minHeight: MinTouchTarget + Space.sm,
    borderRadius: Radius.control,
    paddingHorizontal: Space.lg,
    fontFamily: Fonts.regular,
    fontSize: FontSize.large,
    outlineWidth: 0,
  },
});
