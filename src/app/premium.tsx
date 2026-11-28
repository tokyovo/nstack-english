import { Link, Stack } from 'expo-router';
import { BadgeCheck, BookOpen, Crown, Download, Info, Sparkles, Users, type LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAccount } from '@/account/use-account';
import { useLearner } from '@/account/use-learner';
import { BackLink } from '@/components/back-link';
import { IconTile } from '@/components/icon-tile';
import { ActionButton } from '@/components/lesson/action-button';
import { Notice } from '@/components/notice';
import { ParentGate } from '@/components/parent-gate';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t, type MessageKey } from '@/i18n';
import { usePlan } from '@/premium/use-premium';

const includes: { key: MessageKey; icon: LucideIcon }[] = [
  { key: 'premium.includes.units', icon: BookOpen },
  { key: 'premium.includes.new', icon: Sparkles },
  { key: 'premium.includes.family', icon: Users },
  { key: 'premium.includes.offline', icon: Download },
];

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** What Premium is and how to get it; payment is not connected yet, and the screen says so. */
function About() {
  const theme = useTheme();
  const plan = usePlan();
  const [account] = useAccount();

  return (
    <>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        <ThemedText type="heading" role="heading" aria-level={2}>
          {t('premium.includesHeading')}
        </ThemedText>
        <View role="list" style={styles.list}>
          {includes.map(({ key, icon }) => (
            <View key={key} role="listitem" style={styles.item}>
              <IconTile icon={icon} hue="ink" size={40} />
              <ThemedText style={styles.itemText}>{t(key)}</ThemedText>
            </View>
          ))}
        </View>
        <ThemedText type="label">{t('premium.price')}</ThemedText>
        <Notice icon={Info} hue="ink" message={t('premium.paymentNotYet')} />
      </View>
      <View style={[styles.card, { backgroundColor: theme.surface }]}>
        <ThemedText type="heading" role="heading" aria-level={2}>
          {t('premium.howHeading')}
        </ThemedText>
        {plan.kind === 'premium' ? (
          <Notice icon={BadgeCheck} hue="success" message={t('premium.active', { date: dateFormat.format(plan.until) })} />
        ) : (
          <ThemedText>{t('premium.how')}</ThemedText>
        )}
        {account.status === 'signedOut' && (
          <Link href="/account" asChild>
            <ActionButton label={t('premium.signIn')} />
          </Link>
        )}
      </View>
    </>
  );
}

export default function PremiumScreen() {
  const theme = useTheme();
  const learner = useLearner();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: t('premium.title') }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <BackLink href="/" label={t('premium.back')} />
          <View style={styles.section}>
            <View style={styles.item}>
              <IconTile icon={Crown} hue="ink" size={56} />
              <ThemedText type="title" role="heading" aria-level={1} style={styles.itemText}>
                {t('premium.title')}
              </ThemedText>
            </View>
            <ThemedText>{t('premium.intro')}</ThemedText>
          </View>
          {/* Plans and payment are for the parent; a child sees the gate. */}
          {learner.status === 'ready' && (learner.child ? <ParentGate child={learner.child} /> : <About />)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth.narrow,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.xxxl,
    gap: Space.xxl,
  },
  section: { gap: Space.lg },
  card: { gap: Space.lg, borderRadius: Radius.card, padding: Space.lg },
  list: { gap: Space.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  itemText: { flex: 1, minWidth: 0 },
});
