import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type TextProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Space, type HueName } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Pick<TextProps, 'role' | 'nativeID' | 'testID'> & {
  icon: LucideIcon;
  /** danger for an error, success for a done action, ink for information. */
  hue: Extract<HueName, 'danger' | 'success' | 'ink'>;
  message: string;
};

/**
 * A message on its colour's tint with an icon: an error next to what caused it, a done action, or
 * information such as being offline. The role (alert, status) and ids sit on the text itself.
 */
export function Notice({ icon: Icon, hue, message, role, nativeID, testID }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: theme[hue].tint }]}>
      <View aria-hidden accessible={false} style={styles.icon}>
        <Icon color={theme[hue].text} size={ICON_SIZE} strokeWidth={2.25} />
      </View>
      <ThemedText role={role} nativeID={nativeID} testID={testID} style={styles.message}>
        {message}
      </ThemedText>
    </View>
  );
}

const ICON_SIZE = 20;

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
    borderRadius: Radius.control,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
  },
  // Centres the icon on the first line of text (line height 24).
  icon: { paddingTop: (24 - ICON_SIZE) / 2 },
  message: { flex: 1, minWidth: 0 },
});
