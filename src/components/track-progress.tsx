import { StyleSheet, View } from 'react-native';

import { Meter } from '@/components/meter';
import { ThemedText } from '@/components/themed-text';
import { Space, Tracks } from '@/constants/theme';
import { unitsOf, type Track } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { isLessonCompleted } from '@/progress';
import type { ProgressState } from '@/progress/use-progress';

type Counts = { done: number; total: number };

function counts(track: Track, state: ProgressState): Counts | null {
  if (state.status !== 'ready') return null;
  const units = unitsOf(track);
  return {
    done: units.filter((unit) => isLessonCompleted(state.progress, unit.id)).length,
    total: units.length,
  };
}

/** "Đã học xong 1/5 bài" once progress is read; nothing while it loads or when it cannot be read. */
export function progressLine(track: Track, state: ProgressState): string | null {
  if (unitsOf(track).length === 0) return t('track.comingSoon');
  const known = counts(track, state);
  return known && t('track.progress', known);
}

/** How far the learner is in a track, as a bar and in words, in white on the track's colour. */
export function TrackProgress({ track, state }: { track: Track; state: ProgressState }) {
  const theme = useTheme();
  const line = progressLine(track, state);
  const known = counts(track, state);
  if (!line) return null;

  return (
    <View style={styles.progress}>
      {known && known.total > 0 && (
        <Meter value={known.done / known.total} fill={theme.onFill} groove={theme[Tracks[track]].lip} />
      )}
      <ThemedText style={[styles.line, { color: theme.onFill }]}>{line}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { gap: Space.sm },
  line: { fontVariant: ['tabular-nums'] },
});
