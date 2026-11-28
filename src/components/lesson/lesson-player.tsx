import { Link } from 'expo-router';
import { Check, CircleCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/lesson/action-button';
import { Celebration } from '@/components/celebration';
import { ExerciseStep } from '@/components/lesson/exercise-step';
import { LessonHue, useLessonHue } from '@/components/lesson/lesson-hue';
import { WordCard } from '@/components/lesson/word-card';
import { Picture } from '@/components/picture';
import { StepBar } from '@/components/step-bar';
import { ThemedText } from '@/components/themed-text';
import { Elevation, Radius, Space, Tracks } from '@/constants/theme';
import { unitsOf, type Exercise, type Unit, type UnitSummary, type Word } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { usePlan } from '@/premium/use-premium';
import { isLessonCompleted, type createProgressStore } from '@/progress';
import { useAnswerSaver } from '@/progress/use-answer-saver';

type ProgressStore = ReturnType<typeof createProgressStore>;

type Step = { kind: 'word'; word: Word } | { kind: 'exercise'; exercise: Exercise };

type Phase =
  | { kind: 'intro' }
  | { kind: 'step'; index: number }
  | { kind: 'saving' }
  | { kind: 'saveFailed' }
  | { kind: 'result' };

/** New words first, each on its own card, then the exercises in the unit's order. */
function stepsOf(unit: Unit): Step[] {
  return [
    ...unit.words.map((word): Step => ({ kind: 'word', word })),
    ...unit.exercises.map((exercise): Step => ({ kind: 'exercise', exercise })),
  ];
}

function nextUnitAfter(unit: Unit): UnitSummary | undefined {
  const track = unitsOf(unit.track);
  return track[track.findIndex((u) => u.id === unit.id) + 1];
}

function useCompleted(store: ProgressStore, profileId: string, unitId: string): boolean {
  const [completed, setCompleted] = useState(false);
  useEffect(() => {
    let current = true;
    store
      .load(profileId)
      .then((progress) => {
        if (current) setCompleted(isLessonCompleted(progress, unitId));
      })
      // Unknown completion shows the lesson as not yet done; it can still be played.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [store, profileId, unitId]);
  return completed;
}

const BAND_PICTURE_SIZE = 96;
const GOAL_ICON_SIZE = 20;

/** The intro: a band in the track colour with the unit's first picture, its goals, the note and Start. */
function Intro({ unit, completed, onStart }: { unit: Unit; completed: boolean; onStart: () => void }) {
  const theme = useTheme();
  const hue = theme[useLessonHue()];
  const picture = unit.words.find((word) => word.picture)?.picture;
  const onFill = { color: theme.onFill };
  return (
    <View style={styles.fill}>
      <View style={[styles.band, { backgroundColor: hue.fill }]} testID="lesson-band">
        <View style={styles.bandText}>
          <ThemedText type="meta" style={onFill}>
            {t('lesson.unitNumber', { number: unit.number })}
          </ThemedText>
          <ThemedText type="title" role="heading" aria-level={1} style={onFill}>
            {unit.title}
          </ThemedText>
          <ThemedText type="meta" style={onFill}>
            {t('lesson.size', { words: unit.words.length, exercises: unit.exercises.length })}
          </ThemedText>
        </View>
        {picture ? <Picture slug={picture} size={BAND_PICTURE_SIZE} /> : null}
      </View>
      {completed ? (
        <View style={[styles.done, { backgroundColor: theme.success.tint }]}>
          <CircleCheck color={theme.success.text} size={GOAL_ICON_SIZE} aria-hidden />
          <ThemedText style={{ color: theme.success.text }} testID="completed">
            {t('lesson.completed')}
          </ThemedText>
        </View>
      ) : null}
      <View style={styles.section}>
        <ThemedText type="heading" role="heading" aria-level={2}>
          {t('lesson.goals')}
        </ThemedText>
        {unit.goals.map((goal) => (
          <View key={goal} style={styles.goal}>
            <Check color={hue.text} size={GOAL_ICON_SIZE} strokeWidth={3} aria-hidden style={styles.goalIcon} />
            <ThemedText style={styles.shrink}>{goal}</ThemedText>
          </View>
        ))}
      </View>
      {unit.note_vi ? (
        <View style={[styles.note, { backgroundColor: theme.raised, shadowColor: theme.shadow }]}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            {t('lesson.note')}
          </ThemedText>
          <ThemedText>{unit.note_vi}</ThemedText>
        </View>
      ) : null}
      <View style={styles.footer}>
        <ActionButton label={completed ? t('lesson.again') : t('lesson.start')} onPress={onStart} testID="start" />
      </View>
    </View>
  );
}

/**
 * The next unit's button; a premium one sends a free learner to /premium, and says so.
 * Links from the result replace the lesson, so Android back never reopens the finished one.
 */
function NextUnitButton({ next }: { next: UnitSummary }) {
  const plan = usePlan();
  const locked = next.access === 'premium' && plan.kind === 'free';
  return (
    <Link href={locked ? '/premium' : `/lesson/${next.id}`} replace asChild>
      <ActionButton
        label={t(locked ? 'lesson.nextUnitPremium' : 'lesson.nextUnit', { title: next.title })}
        testID="next-unit"
      />
    </Link>
  );
}

function Result({ unit, correct }: { unit: Unit; correct: number }) {
  const total = unit.exercises.length;
  const next = nextUnitAfter(unit);
  const hue = useLessonHue();
  return (
    <View style={styles.fill}>
      <ThemedText type="title" role="heading" aria-level={1}>
        {t('lesson.resultTitle')}
      </ThemedText>
      <Celebration hue={hue} burst={[hue]} count={unit.words.length} label={t('lesson.resultWords')}>
        <ThemedText type="label" testID="score">
          {t('lesson.resultScore', { correct, total })}
        </ThemedText>
        <ThemedText style={styles.centred}>
          {correct === total ? t('lesson.resultPerfect') : t('lesson.resultKeepGoing')}
        </ThemedText>
      </Celebration>
      <View style={styles.footer}>
        {next ? <NextUnitButton next={next} /> : null}
        <Link href={`/track/${unit.track}`} dismissTo asChild>
          <ActionButton
            label={t('lesson.backToTrack')}
            kind={next ? 'secondary' : 'primary'}
            testID="back-to-track"
          />
        </Link>
      </View>
    </View>
  );
}

/** One lesson from intro to result; answers and completion go to the progress store. */
type LessonPlayerProps = {
  unit: Unit;
  store: ProgressStore;
  /** The device copy of progress the learner's answers go to (src/account useLearner). */
  profileId: string;
};

export function LessonPlayer(props: LessonPlayerProps) {
  return (
    <LessonHue.Provider value={Tracks[props.unit.track]}>
      <LessonSteps {...props} />
    </LessonHue.Provider>
  );
}

function LessonSteps({ unit, store, profileId }: LessonPlayerProps) {
  const theme = useTheme();
  const steps = stepsOf(unit);
  const completed = useCompleted(store, profileId, unit.id);
  const saver = useAnswerSaver(store, profileId);
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const [correct, setCorrect] = useState(0);
  // Steps the bar shows as done: those passed, and the current one as soon as it is answered right.
  const [filled, setFilled] = useState(0);

  async function finish() {
    setPhase({ kind: 'saving' });
    try {
      await saver.flush();
      await store.completeLesson(profileId, { unitId: unit.id, correct, total: unit.exercises.length });
      setPhase({ kind: 'result' });
    } catch {
      setPhase({ kind: 'saveFailed' });
    }
  }

  function advance(index: number) {
    setFilled(index + 1);
    if (index + 1 < steps.length) setPhase({ kind: 'step', index: index + 1 });
    else finish();
  }

  function onAnswer(index: number, exercise: Exercise, isCorrect: boolean) {
    if (isCorrect) {
      setCorrect((n) => n + 1);
      setFilled(index + 1);
    }
    saver.record({ itemId: exercise.id, correct: isCorrect });
  }

  switch (phase.kind) {
    case 'intro':
      return (
        <Intro
          unit={unit}
          completed={completed}
          onStart={() => {
            setCorrect(0);
            setFilled(0);
            setPhase({ kind: 'step', index: 0 });
          }}
        />
      );
    case 'step': {
      const step = steps[phase.index];
      return (
        <View style={styles.fill}>
          <StepBar
            label={t('lesson.step', { current: phase.index + 1, total: steps.length })}
            current={filled}
            total={steps.length}
            hue={Tracks[unit.track]}
          />
          {step.kind === 'word' ? (
            <View style={styles.fill}>
              <WordCard key={step.word.id} word={step.word} />
              <View style={styles.footer}>
                <ActionButton label={t('lesson.continue')} onPress={() => advance(phase.index)} testID="continue" />
              </View>
            </View>
          ) : (
            <ExerciseStep
              key={step.exercise.id}
              exercise={step.exercise}
              words={unit.words}
              onAnswer={(isCorrect) => onAnswer(phase.index, step.exercise, isCorrect)}
              onContinue={() => advance(phase.index)}
            />
          )}
        </View>
      );
    }
    case 'saving':
      return <ThemedText role="status">{t('lesson.saving')}</ThemedText>;
    case 'saveFailed':
      return (
        <View style={styles.fill}>
          <ThemedText role="alert" style={{ color: theme.danger.text }}>
            {t('lesson.saveError')}
          </ThemedText>
          <View style={styles.footer}>
            <ActionButton label={t('lesson.retrySave')} onPress={finish} testID="retry-save" />
          </View>
        </View>
      );
    case 'result':
      return <Result unit={unit} correct={correct} />;
  }
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1, gap: Space.xl },
  section: { gap: Space.sm },
  footer: { marginTop: 'auto', gap: Space.md, paddingTop: Space.lg },
  band: {
    borderRadius: Radius.card,
    padding: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
  },
  bandText: { flex: 1, minWidth: 0, gap: Space.xs },
  done: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderRadius: Radius.pill,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
  },
  goal: { flexDirection: 'row', gap: Space.sm },
  goalIcon: { marginTop: 2 },
  shrink: { flexShrink: 1, minWidth: 0 },
  centred: { textAlign: 'center' },
  note: {
    borderRadius: Radius.card,
    padding: Space.lg,
    gap: Space.sm,
    shadowOffset: Elevation.offset,
    shadowRadius: Elevation.radius,
    shadowOpacity: 1,
    elevation: Elevation.android,
  },
});
