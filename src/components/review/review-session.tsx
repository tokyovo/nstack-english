import { Link } from 'expo-router';
import { CircleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Celebration } from '@/components/celebration';
import { EmptyState } from '@/components/empty-state';
import { ActionButton } from '@/components/lesson/action-button';
import { ExerciseStep } from '@/components/lesson/exercise-step';
import { Notice } from '@/components/notice';
import { StepBar } from '@/components/step-bar';
import { ThemedText } from '@/components/themed-text';
import { Space, Tracks } from '@/constants/theme';
import type { Word } from '@/content';
import { t, type MessageKey } from '@/i18n';
import { illustrations } from '@/pictures/illustrations';
import { reviewUnits } from '@/premium';
import { type createProgressStore } from '@/progress';
import { useAnswerSaver } from '@/progress/use-answer-saver';
import { boxAfter, whyNothingDue, type NothingDue } from '@/review/schedule';
import { reviewSession, type ReviewItem } from '@/review/session';
import { canRecognise } from '@/speech/recognition';

type ProgressStore = ReturnType<typeof createProgressStore>;

type Phase =
  | { kind: 'loading' }
  | { kind: 'loadFailed' }
  | { kind: 'nothing'; why: NothingDue }
  | { kind: 'step'; items: ReviewItem[]; words: Word[]; index: number }
  | { kind: 'saving'; total: number }
  | { kind: 'saveFailed'; total: number }
  | { kind: 'result'; total: number };

const systemClock = () => new Date();

type Props = {
  store: ProgressStore;
  /** The device copy of progress reviewed and answered into (src/account useLearner). */
  profileId: string;
  now?: () => Date;
  random?: () => number;
};

/** Goes back down to home instead of stacking it on the review, so Android back never reopens the review. */
function HomeButton() {
  return (
    <Link href="/" dismissTo asChild>
      <ActionButton label={t('lesson.home')} testID="home" />
    </Link>
  );
}

/** What to do when nothing is due, shown here and on home. */
export const nothingDueHint: Record<NothingDue, MessageKey> = {
  notLearned: 'review.noneHint',
  firstReviewSoon: 'review.firstSoon',
  allReviewed: 'review.allDone',
};

const nothingDuePicture: Record<NothingDue, string> = {
  notLearned: illustrations.nothingLearned,
  firstReviewSoon: illustrations.reviewSoon,
  allReviewed: illustrations.allReviewed,
};

function Nothing({ why }: { why: NothingDue }) {
  return (
    <View style={styles.fill}>
      <EmptyState picture={nothingDuePicture[why]} title={t('review.none')} level={1} hint={t(nothingDueHint[why])} />
      <View style={styles.footer}>
        <HomeButton />
      </View>
    </View>
  );
}

/** A review mixes tracks, so its burst takes every track's colour. */
const trackHues = Object.values(Tracks);

function Result({ correct, total }: { correct: number; total: number }) {
  return (
    <View style={styles.fill}>
      <ThemedText type="title" role="heading" aria-level={1}>
        {t('review.resultTitle')}
      </ThemedText>
      <Celebration hue="ink" burst={trackHues} count={total} label={t('review.resultWords')}>
        <ThemedText type="label" testID="score">
          {t('review.resultScore', { correct, total })}
        </ThemedText>
        <ThemedText style={styles.centred}>{t('review.resultNext')}</ThemedText>
      </Celebration>
      <View style={styles.footer}>
        <HomeButton />
      </View>
    </View>
  );
}

/** A review of the items due now, from the first exercise to the result. Answers go under each item id, with the box each leads to. */
export function ReviewSession({ store, profileId, now = systemClock, random = Math.random }: Props) {
  const saver = useAnswerSaver(store, profileId);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [correct, setCorrect] = useState(0);

  // Built once, when the progress is read, so the answers given during the review do not reshuffle it.
  useEffect(() => {
    let current = true;
    store
      .load(profileId)
      .then(async (progress) => ({ progress, units: await reviewUnits(progress) }))
      .then(
        ({ progress, units }) => {
          if (!current) return;
          const items = reviewSession(progress, units, now(), random, { speak: canRecognise() });
          setPhase(
            items.length > 0
              ? { kind: 'step', items, words: units.flatMap((unit) => unit.words), index: 0 }
              : { kind: 'nothing', why: whyNothingDue(progress, units) }
          );
        },
        () => current && setPhase({ kind: 'loadFailed' })
      );
    return () => {
      current = false;
    };
  }, [store, profileId, now, random]);

  async function finish(total: number) {
    setPhase({ kind: 'saving', total });
    try {
      await saver.flush();
      setPhase({ kind: 'result', total });
    } catch {
      setPhase({ kind: 'saveFailed', total });
    }
  }

  function onAnswer(item: ReviewItem, isCorrect: boolean) {
    if (isCorrect) setCorrect((n) => n + 1);
    saver.record({ itemId: item.itemId, correct: isCorrect, box: boxAfter(item.box, isCorrect) });
  }

  switch (phase.kind) {
    case 'loading':
      return <ThemedText role="status">{t('review.loading')}</ThemedText>;
    case 'loadFailed':
      return (
        <View style={styles.fill}>
          <Notice icon={CircleAlert} hue="danger" role="alert" message={t('review.loadError')} />
          <View style={styles.footer}>
            <HomeButton />
          </View>
        </View>
      );
    case 'nothing':
      return <Nothing why={phase.why} />;
    case 'step': {
      const { items, index } = phase;
      const item = items[index];
      return (
        <View style={styles.fill}>
          <StepBar
            label={t('review.step', { current: index + 1, total: items.length })}
            current={index + 1}
            total={items.length}
          />
          <ExerciseStep
            key={item.itemId}
            exercise={item.exercise}
            words={phase.words}
            onAnswer={(isCorrect) => onAnswer(item, isCorrect)}
            onContinue={() =>
              index + 1 < items.length ? setPhase({ ...phase, index: index + 1 }) : finish(items.length)
            }
          />
        </View>
      );
    }
    case 'saving':
      return <ThemedText role="status">{t('lesson.saving')}</ThemedText>;
    case 'saveFailed':
      return (
        <View style={styles.fill}>
          <Notice icon={CircleAlert} hue="danger" role="alert" message={t('lesson.saveError')} />
          <View style={styles.footer}>
            <ActionButton label={t('lesson.retrySave')} onPress={() => finish(phase.total)} testID="retry-save" />
          </View>
        </View>
      );
    case 'result':
      return <Result correct={correct} total={phase.total} />;
  }
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1, gap: Space.xl },
  footer: { marginTop: 'auto', gap: Space.md, paddingTop: Space.lg },
  centred: { textAlign: 'center' },
});
