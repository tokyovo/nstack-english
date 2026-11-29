import { Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

/** "Premium" on a unit that needs it, with a Lucide lock while the learner does not have Premium. */
export function PremiumTag({ locked }: { locked: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: theme.ink.tint }]}>
      {locked && (
        <View testID="premium-lock" aria-hidden>
          <Lock color={theme.ink.text} size={14} strokeWidth={2.5} />
        </View>
      )}
      <ThemedText type="meta" style={[styles.text, { color: theme.ink.text }]}>
        {t('unit.premium')}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Space.sm,
    paddingVertical: 2,
  },
  text: { fontFamily: Fonts.semiBold },
});
