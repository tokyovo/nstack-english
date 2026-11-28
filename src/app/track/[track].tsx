import { Stack, useLocalSearchParams } from 'expo-router';
import { BookOpen, CircleCheck } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLearner } from '@/account/use-learner';
import { BackLink } from '@/components/back-link';
import { IconTile } from '@/components/icon-tile';
import { ListRow } from '@/components/list-row';
import { Picture } from '@/components/picture';
import { PremiumTag } from '@/components/premium-tag';
import { ThemedText } from '@/components/themed-text';
import { TrackProgress } from '@/components/track-progress';
import { Fonts, MaxContentWidth, Radius, Space, Tracks } from '@/constants/theme';
import { levels, tracks, unitsOf, type Track, type UnitSummary } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { trackPictures } from '@/pictures/tracks';
import type { Plan } from '@/premium';
import { usePlan } from '@/premium/use-premium';
import { isLessonCompleted } from '@/progress';
import { useProgress, type ProgressState } from '@/progress/use-progress';

const BAND_PICTURE_SIZE = 96;
const UNIT_TILE_SIZE = 56;
/** Unit tiles sit two to a row once a row has room for two of this width (the 640 px column). */
const MIN_TILE_WIDTH = 260;

function isTrack(value: unknown): value is Track {
  return tracks.some((track) => track === value);
}

function rowLabel(unit: UnitSummary, status: string | null, locked: boolean): string {
  const { number, title } = unit;
  if (locked) return t('unit.rowLabelLocked', { number, title });
  if (unit.access === 'premium') {
    return status
      ? t('unit.rowLabelPremium', { number, title, status })
      : t('unit.rowLabelPremiumLoading', { number, title });
  }
  return status ? t('unit.rowLabel', { number, title, status }) : t('unit.rowLabelLoading', { number, title });
}

type UnitTileProps = {
  unit: UnitSummary;
  progress: ProgressState;
  plan: Plan;
  width?: number;
};

/** A unit: its picture on the track's tint, number, title, completion, and Premium with a lock if closed. */
function UnitTile({ unit, progress, plan, width }: UnitTileProps) {
  const theme = useTheme();
  const hue = Tracks[unit.track];
  // Unknown (loading, offline) opens the lesson, which asks the server or uses the device copy.
  const locked = unit.access === 'premium' && plan.kind === 'free';
  const completed = progress.status === 'ready' && isLessonCompleted(progress.progress, unit.id);
  const status = progress.status === 'ready' && !locked ? t(completed ? 'unit.completed' : 'unit.notStarted') : null;

  return (
    <ListRow
      href={locked ? '/premium' : `/lesson/${unit.id}`}
      testID={`unit-${unit.id}`}
      style={[styles.tile, width !== undefined && { width }]}
      accessibilityLabel={rowLabel(unit, status, locked)}>
      {unit.picture ? (
        <IconTile hue={hue} picture={unit.picture} size={UNIT_TILE_SIZE} />
      ) : (
        <IconTile hue={hue} icon={BookOpen} size={UNIT_TILE_SIZE} />
      )}
      <View style={styles.tileText}>
        <View style={styles.tileTop}>
          <ThemedText type="meta">{t('unit.number', { number: unit.number })}</ThemedText>
          {unit.access === 'premium' && <PremiumTag locked={locked} />}
        </View>
        <ThemedText type="label">{unit.title}</ThemedText>
        {status && (
          <View style={styles.status}>
            {completed && <CircleCheck color={theme.success.text} size={18} strokeWidth={2.5} aria-hidden />}
            <ThemedText type="meta" style={completed && [styles.completed, { color: theme.success.text }]}>
              {status}
            </ThemedText>
          </View>
        )}
      </View>
    </ListRow>
  );
}

/** The units of one level as tiles, two to a row where the column is wide enough. */
function UnitGrid({ units, progress, plan }: { units: UnitSummary[]; progress: ProgressState; plan: Plan }) {
  const [width, setWidth] = useState(0);
  const twoUp = width >= MIN_TILE_WIDTH * 2 + Space.md;
  const tileWidth = twoUp ? (width - Space.md) / 2 : undefined;

  return (
    <View style={styles.grid} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      {units.map((unit) => (
        <UnitTile key={unit.id} unit={unit} progress={progress} plan={plan} width={tileWidth} />
      ))}
    </View>
  );
}

/** The top of a track: its name, picture and progress on a band in the track's colour. */
function TrackBand({ track, progress }: { track: Track; progress: ProgressState }) {
  const theme = useTheme();
  return (
    <View style={[styles.band, { backgroundColor: theme[Tracks[track]].fill }]} testID="track-band">
      <View style={styles.bandText}>
        <ThemedText type="title" role="heading" aria-level={1} style={{ color: theme.onFill }}>
          {t(`track.${track}.name`)}
        </ThemedText>
        <TrackProgress track={track} state={progress} />
      </View>
      <Picture slug={trackPictures[track]} size={BAND_PICTURE_SIZE} />
    </View>
  );
}

function TrackUnits({ track }: { track: Track }) {
  const learner = useLearner();
  const progress = useProgress(learner.status === 'ready' ? learner.progressId : undefined);
  const plan = usePlan();
  const units = unitsOf(track);
  const byLevel = levels
    .map((level) => ({
      level,
      units: units.filter((unit) => unit.level === level),
    }))
    .filter((group) => group.units.length > 0);

  return (
    <>
      <TrackBand track={track} progress={progress} />
      {progress.status === 'error' && <ThemedText role="alert">{t('track.progressError')}</ThemedText>}
      {byLevel.length === 0 && <ThemedText>{t('track.empty')}</ThemedText>}
      {byLevel.map((group) => (
        <View key={group.level} style={styles.level}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            {t(`level.${group.level}`)}
          </ThemedText>
          <UnitGrid units={group.units} progress={progress} plan={plan} />
        </View>
      ))}
    </>
  );
}

export default function TrackScreen() {
  const theme = useTheme();
  const { track } = useLocalSearchParams<{ track: string }>();
  const title = isTrack(track) ? t(`track.${track}.name`) : t('track.notFound');

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <BackLink href="/" label={t('track.back')} />
          {isTrack(track) ? (
            <TrackUnits track={track} />
          ) : (
            <ThemedText type="title" role="heading" aria-level={1}>
              {title}
            </ThemedText>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth.wide,
    paddingHorizontal: Space.xl,
    paddingTop: Space.xl,
    paddingBottom: Space.xxxl,
    gap: Space.xl,
  },
  band: {
    borderRadius: Radius.card,
    padding: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  bandText: {
    flex: 1,
    minWidth: 0,
    gap: Space.md,
  },
  level: {
    gap: Space.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.md,
  },
  tile: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  tileText: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  completed: {
    fontFamily: Fonts.semiBold,
  },
});
