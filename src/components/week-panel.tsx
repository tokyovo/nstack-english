import { CalendarCheck, Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { IconTile } from '@/components/icon-tile';
import { ThemedText } from '@/components/themed-text';
import { Elevation, Fonts, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { localDay } from '@/progress';
import { streak, weekOf } from '@/progress/streak';

const TILE_SIZE = 48;
const DOT_SIZE = 32;
const TODAY_RING = 2;
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

type DayProps = { weekday: (typeof WEEKDAYS)[number]; practised: boolean; today: boolean };

/** One day of the week: its short name over a dot, filled with a check when practised; today ringed. */
function DayDot({ weekday, practised, today }: DayProps) {
  const theme = useTheme();
  const name = t(`weekday.long.${weekday}`);
  const day = today ? t('home.today', { day: name }) : name;
  const label = t(practised ? 'home.dayPractised' : 'home.dayNotPractised', { day });

  return (
    <View role="img" accessible accessibilityLabel={label} style={styles.day}>
      <ThemedText
        type="meta"
        style={today ? [styles.today, { color: theme.ink.text }] : undefined}
        aria-hidden
        accessible={false}>
        {t(`weekday.short.${weekday}`)}
      </ThemedText>
      <View
        style={[styles.ring, { borderColor: today ? theme.ink.base : 'transparent' }]}
        aria-hidden
        accessible={false}>
        <View style={[styles.dot, { backgroundColor: practised ? theme.ink.fill : theme.ink.tint }]}>
          {practised && <Check color={theme.onFill} size={18} strokeWidth={3} />}
        </View>
      </View>
    </View>
  );
}

/**
 * This week (Monday to Sunday, local) as seven day dots, how many days were practised, and the fair
 * streak; nothing before the first practised day, and no streak line while it is 0.
 */
export function WeekPanel({ days }: { days: readonly string[] }) {
  const theme = useTheme();
  if (days.length === 0) return null;
  const today = localDay(new Date());
  const practised = new Set(days);
  const week = weekOf(today);
  const count = week.filter((day) => practised.has(day)).length;
  const run = streak(days, today);
  const shadow = `${Elevation.offset.width}px ${Elevation.offset.height}px ${Elevation.radius}px ${theme.shadow}`;

  return (
    <View style={[styles.panel, { backgroundColor: theme.raised, boxShadow: shadow }]} testID="week-panel">
      <View style={styles.header}>
        <IconTile hue="ink" icon={CalendarCheck} size={TILE_SIZE} />
        <View style={styles.headerText}>
          <ThemedText type="heading" role="heading" aria-level={2} style={styles.number}>
            {t('home.week', { count })}
          </ThemedText>
          {run > 0 && (
            <ThemedText type="label" style={[styles.number, { color: theme.ink.text }]}>
              {t('home.streak', { count: run })}
            </ThemedText>
          )}
        </View>
      </View>
      <View style={styles.week}>
        {week.map((day, i) => (
          <DayDot key={day} weekday={WEEKDAYS[i]} practised={practised.has(day)} today={day === today} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.card,
    padding: Space.xl,
    gap: Space.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs,
  },
  number: {
    fontVariant: ['tabular-nums'],
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    alignItems: 'center',
    gap: Space.sm,
  },
  // Same size as the other days, so every dot sits on one line; only the weight and colour mark today.
  today: {
    fontFamily: Fonts.bold,
  },
  ring: {
    borderWidth: TODAY_RING,
    borderRadius: Radius.pill,
    padding: TODAY_RING,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
