import { Link } from 'expo-router';
import { Play, RotateCcw, UserRound } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { type AccountState, type Profile } from '@/account';
import { useAccount } from '@/account/use-account';
import { useLearner } from '@/account/use-learner';
import { IconTile } from '@/components/icon-tile';
import { ActionButton } from '@/components/lesson/action-button';
import { ListRow } from '@/components/list-row';
import { Picture } from '@/components/picture';
import { AVATAR_SIZE } from '@/components/picture-picker';
import { nothingDueHint } from '@/components/review/review-session';
import { Tactile } from '@/components/tactile';
import { ThemedText } from '@/components/themed-text';
import { WeekPanel } from '@/components/week-panel';
import { progressLine, TrackProgress } from '@/components/track-progress';
import { Elevation, MaxContentWidth, Radius, Space, Tracks } from '@/constants/theme';
import { tracks, unitLabel, unitsOf, type Track, type UnitSummary } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { avatars } from '@/pictures/avatars';
import { trackPictures } from '@/pictures/tracks';
import type { Plan } from '@/premium';
import { usePlan, useReviewUnits } from '@/premium/use-premium';
import { nextLesson } from '@/progress/next-lesson';
import { useProgress, type ProgressState } from '@/progress/use-progress';
import { dueItems, whyNothingDue } from '@/review/schedule';

const TRACK_PICTURE_SIZE = 96;
const TILE_SIZE = 48;
const NEXT_PICTURE_SIZE = 64;

/** "Đã đăng nhập: lan@example.com", an invitation when signed out, nothing while it loads. */
function accountLine(account: AccountState): string | null {
  if (account.status === 'signedIn') return t('home.signedIn', { email: account.user.email });
  if (account.status === 'signedOut') return t('home.signedOut');
  return null;
}

/** A child learning sees the kids track first; everyone else the tracks in their usual order. */
function tracksFor(child: Profile | null): readonly Track[] {
  return child ? [...tracks].sort((a, b) => Number(b === 'kids') - Number(a === 'kids')) : tracks;
}

/** The way to the account; while a child is learning it is marked for the parent (the gate is behind it). */
function AccountRow({ child }: { child: Profile | null }) {
  const [account] = useAccount();
  const title = child ? t('home.parentArea') : t('home.account');
  const line = child ? t('home.parentAreaHint') : accountLine(account);
  return (
    <ListRow
      href="/account"
      testID="home-account"
      style={styles.iconRow}
      accessibilityLabel={line ? t('home.accountLabel', { title, state: line }) : title}>
      <IconTile hue="ink" icon={UserRound} size={TILE_SIZE} />
      <View style={styles.rowText}>
        <ThemedText type="label">{title}</ThemedText>
        {line && <ThemedText type="meta">{line}</ThemedText>}
      </View>
    </ListRow>
  );
}

/** A tall card in the track's own colour: its picture, name, description and how far the learner is. */
function TrackCard({ track, progress }: { track: Track; progress: ProgressState }) {
  const theme = useTheme();
  const name = t(`track.${track}.name`);
  const description = t(`track.${track}.description`);
  const line = progressLine(track, progress);
  const onFill = { color: theme.onFill };

  return (
    <Link href={`/track/${track}`} asChild>
      <Tactile
        tone={Tracks[track]}
        role="link"
        testID={`track-${track}`}
        accessibilityLabel={
          line
            ? t('track.rowLabel', { name, description, progress: line })
            : t('track.rowLabelLoading', { name, description })
        }
        style={styles.trackCard}>
        <View style={styles.trackText}>
          <ThemedText type="heading" style={onFill}>
            {name}
          </ThemedText>
          <ThemedText style={onFill}>{description}</ThemedText>
          <TrackProgress track={track} state={progress} />
        </View>
        <Picture slug={trackPictures[track]} size={TRACK_PICTURE_SIZE} />
      </Tactile>
    </Link>
  );
}

/** Every unit in content order, each track as `unitsOf` lists it. */
const allUnits: readonly UnitSummary[] = tracks.flatMap(unitsOf);

/** A premium unit is open only with the entitlement; while the plan is unknown it counts as locked. */
function opensFor(plan: Plan) {
  return (unit: UnitSummary) => unit.access === 'free' || plan.kind === 'premium';
}

/** The one obvious next step once a lesson is done: the next unit of the latest track, in its colour. */
function ContinueCard({ state }: { state: ProgressState }) {
  const theme = useTheme();
  const plan = usePlan();
  const next = state.status === 'ready' ? nextLesson(state.progress, allUnits, opensFor(plan)) : undefined;
  if (!next) return null;
  const track = t(`track.${next.track}.name`);
  const onFill = { color: theme.onFill };

  return (
    <View style={styles.list}>
      <ThemedText type="heading" role="heading" aria-level={2}>
        {t('home.continue')}
      </ThemedText>
      <Link href={`/lesson/${next.id}`} asChild>
        <Tactile
          tone={Tracks[next.track]}
          role="link"
          testID="continue-lesson"
          accessibilityLabel={t('home.continueLabel', { unit: unitLabel(next), title: next.title, track })}
          style={styles.continueCard}>
          <IconTile hue={Tracks[next.track]} picture={next.picture} size={NEXT_PICTURE_SIZE} />
          <View style={styles.trackText}>
            <ThemedText style={onFill}>{t('home.continueWhere', { track, unit: unitLabel(next) })}</ThemedText>
            <ThemedText type="heading" style={onFill}>
              {next.title}
            </ThemedText>
          </View>
          <Play color={theme.onFill} size={28} strokeWidth={2.5} fill={theme.onFill} aria-hidden />
        </Tactile>
      </Link>
    </View>
  );
}

/** How many words are due now, or why there are none; nothing until progress and its units are read. */
function ReviewPanel({ state }: { state: ProgressState }) {
  const theme = useTheme();
  const units = useReviewUnits(state.status === 'ready' ? state.progress : undefined);
  if (state.status !== 'ready' || !units) return null;
  const due = dueItems(state.progress, units, new Date()).length;
  const shadow = `${Elevation.offset.width}px ${Elevation.offset.height}px ${Elevation.radius}px ${theme.shadow}`;

  return (
    <View style={[styles.panel, { backgroundColor: theme.raised, boxShadow: shadow }]} testID="review-panel">
      <View style={styles.iconRow}>
        <IconTile hue="ink" icon={RotateCcw} size={TILE_SIZE} />
        <View style={styles.rowText}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            {t('review.title')}
          </ThemedText>
          {due > 0 ? (
            <ThemedText type="label" testID="due-count" style={styles.count}>
              {t('review.dueCount', { count: due })}
            </ThemedText>
          ) : (
            <ThemedText type="label">{t('review.none')}</ThemedText>
          )}
        </View>
      </View>
      {due > 0 ? (
        <Link href="/review" asChild>
          <ActionButton label={t('review.start')} testID="review-start" />
        </Link>
      ) : (
        <ThemedText>{t(nothingDueHint[whyNothingDue(state.progress, units)])}</ThemedText>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const learner = useLearner();
  const child = learner.status === 'ready' ? learner.child : null;
  const progress = useProgress(learner.status === 'ready' ? learner.progressId : undefined);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <View style={styles.intro}>
            <ThemedText type="title" role="heading" aria-level={1}>
              {t('app.name')}
            </ThemedText>
            <ThemedText type="lead">{t('home.tagline')}</ThemedText>
            {child && (
              <View style={styles.greeting}>
                {child.picture && <Picture slug={avatars[child.picture].slug} size={AVATAR_SIZE} />}
                <ThemedText type="heading">{t('home.greeting', { name: child.name })}</ThemedText>
              </View>
            )}
          </View>

          <ContinueCard state={progress} />

          {progress.status === 'ready' && <WeekPanel days={progress.progress.days} />}

          <View style={styles.list}>
            <ThemedText type="heading" role="heading" aria-level={2}>
              {t('home.chooseTrack')}
            </ThemedText>
            {tracksFor(child).map((track) => (
              <TrackCard key={track} track={track} progress={progress} />
            ))}
          </View>

          <ReviewPanel state={progress} />

          <AccountRow child={child} />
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
    paddingVertical: Space.xxxl,
    gap: Space.xxl,
  },
  intro: {
    gap: Space.md,
  },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  list: {
    gap: Space.lg,
  },
  trackCard: {
    borderRadius: Radius.card,
    padding: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  continueCard: {
    borderRadius: Radius.card,
    padding: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  trackText: {
    flex: 1,
    minWidth: 0,
    gap: Space.sm,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs,
  },
  panel: {
    borderRadius: Radius.card,
    padding: Space.xl,
    gap: Space.lg,
  },
  count: {
    fontVariant: ['tabular-nums'],
  },
});
