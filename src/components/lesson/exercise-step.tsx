import { Check, X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type ViewProps } from 'react-native';

import { useCanListen } from '@/audio/play';
import { playSound } from '@/audio/sounds';
import { GridCard } from '@/components/grid-card';
import { ActionButton } from '@/components/lesson/action-button';
import { BuildSentence } from '@/components/lesson/build-sentence';
import { ChoiceList } from '@/components/lesson/choice-list';
import { useLessonHue } from '@/components/lesson/lesson-hue';
import { ListenButton } from '@/components/lesson/listen-button';
import { SpeakAnswer } from '@/components/lesson/speak-answer';
import { TypeAnswer } from '@/components/lesson/type-answer';
import { EnglishText, ThemedText } from '@/components/themed-text';
import { Elevation, Radius, Space, type HueName } from '@/constants/theme';
import type { Exercise, Word } from '@/content';
import { useMotionPreference, type MotionPreference } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { rightAnswer } from '@/lesson/answers';

type Props = {
  exercise: Exercise;
  /** The words a choose_meaning prompt names by id: the unit's, or the review's. */
  words: readonly Word[];
  /** Called once, when the learner commits an answer. */
  onAnswer: (correct: boolean) => void;
  onContinue: () => void;
  /** Orders the choice options; Math.random unless a test passes a seeded source. */
  random?: () => number;
};

/** Who judged an answer: the app (the default), or the learner marking a speak step themselves. */
export type AnswerSource = { by: 'machine' | 'self' };

/** A committed answer and who judged it. */
type Mark = { correct: boolean } & AnswerSource;

/** The sheet's heading: a verdict when the app judged, the learner's own mark when they did. */
function markHeading({ correct, by }: Mark): string {
  if (by === 'self') return correct ? t('lesson.selfMarkedPass') : t('lesson.selfMarkedFail');
  return correct ? t('lesson.correct') : t('lesson.wrong');
}

const ICON_TILE = 40;
const ICON_SIZE = 24;

/** The notebook card the prompt sits on, tinted in the lesson colour. */
function PromptCard(props: ViewProps) {
  return <GridCard hue={useLessonHue()} {...props} style={[styles.prompt, props.style]} />;
}

/** English being taught, large, in the lesson's deep colour. */
function TaughtWord({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <EnglishText type="word" style={{ color: theme[useLessonHue()].text }}>
      {children}
    </EnglishText>
  );
}

/** Vietnamese text the learner translates, shown large in plain text colour. */
function VietnamesePrompt({ text }: { text: string }) {
  return <ThemedText type="heading">{text}</ThemedText>;
}

function EnglishPrompt({ text, testID }: { text: string; testID?: string }) {
  return (
    <PromptCard testID={testID}>
      <TaughtWord>{text}</TaughtWord>
    </PromptCard>
  );
}

const SHEET_RISE = 24;
const SHEET_MS = 200;

/**
 * Slides the sheet up from just below its place when, as it opens, motion is known to be allowed;
 * otherwise (reduced, or not read yet) it is simply there and never moves.
 */
function useRise(motion: MotionPreference) {
  const [rises] = useState(motion === 'full');
  const [offset] = useState(() => new Animated.Value(rises ? SHEET_RISE : 0));
  const reduced = motion === 'reduced';
  useEffect(() => {
    if (!rises) return;
    if (reduced) {
      offset.setValue(0);
      return;
    }
    const rise = Animated.timing(offset, {
      toValue: 0,
      duration: SHEET_MS,
      easing: Easing.out(Easing.cubic),
      // The JS driver: one short animation of one view, and the same values on web, native and in Jest.
      useNativeDriver: false,
    });
    rise.start();
    return () => rise.stop();
  }, [offset, rises, reduced]);
  return offset;
}

/** The answer sheet: success or danger tint, an icon, the right answer to hear, and Continue. */
function Feedback({
  exercise,
  mark,
  motion,
  onContinue,
}: {
  exercise: Exercise;
  mark: Mark;
  /** Read by the step, so it is known by the time an answer opens the sheet. */
  motion: MotionPreference;
  onContinue: () => void;
}) {
  const theme = useTheme();
  const { correct } = mark;
  const sheetHue: HueName = correct ? 'success' : 'danger';
  const hue = theme[sheetHue];
  const Icon = correct ? Check : X;
  const offset = useRise(motion);
  const answer = rightAnswer(exercise);
  const answerIsEnglish = exercise.type !== 'choose_meaning';
  const canListen = useCanListen(answerIsEnglish ? answer : undefined);

  return (
    <Animated.View
      style={[
        styles.sheet,
        {
          backgroundColor: hue.tint,
          shadowColor: theme.shadow,
          transform: [{ translateY: offset }],
        },
      ]}
      testID="feedback">
      <View role="status" aria-live="polite" accessibilityLiveRegion="polite" style={styles.sheetText}>
        <View style={styles.sheetTitle}>
          <View style={[styles.sheetIcon, { backgroundColor: hue.fill }]} aria-hidden>
            <Icon
              color={theme.onFill}
              size={ICON_SIZE}
              strokeWidth={3}
              testID={correct ? 'feedback-icon-correct' : 'feedback-icon-wrong'}
            />
          </View>
          <ThemedText type="heading" style={[styles.shrink, { color: hue.text }]}>
            {markHeading(mark)}
          </ThemedText>
        </View>
        {correct ? null : <ThemedText>{t('lesson.rightAnswer', { answer })}</ThemedText>}
        {!correct && exercise.hint_vi ? <ThemedText>{exercise.hint_vi}</ThemedText> : null}
      </View>
      {!correct && canListen ? <ListenButton text={answer} testID="listen-answer" /> : null}
      <ActionButton
        label={t('lesson.continue')}
        hue={sheetHue}
        onPress={onContinue}
        testID="continue"
      />
    </Animated.View>
  );
}

/** The English a learner hears on "Nghe" in this exercise, if any. */
function heardText(exercise: Exercise): string | undefined {
  if (exercise.type === 'listen_choose') return exercise.audio;
  if (exercise.type === 'speak') return exercise.text;
  return undefined;
}

/** One exercise: instruction, prompt, the answer control, then feedback and "Tiếp tục". */
export function ExerciseStep({ exercise, words, onAnswer, onContinue, random }: Props) {
  const canListen = useCanListen(heardText(exercise));
  const englishPicture = (option: string) => words.find((word) => word.en === option)?.picture;
  // An option may give one of a word's meanings: "bố" of "bố, ba".
  const vietnamesePicture = (option: string) =>
    words.find((word) => word.vi === option || word.vi.split(',').some((meaning) => meaning.trim() === option))
      ?.picture;
  const motion = useMotionPreference();
  const [mark, setMark] = useState<Mark | null>(null);
  const answered = mark !== null;

  function check(isCorrect: boolean, { by }: AnswerSource = { by: 'machine' }) {
    if (answered) return;
    setMark({ correct: isCorrect, by });
    playSound(isCorrect ? 'correct' : 'wrong');
    onAnswer(isCorrect);
  }

  let instruction: string;
  let prompt: ReactNode;
  let control: ReactNode;
  switch (exercise.type) {
    case 'choose_meaning':
      instruction = t('lesson.chooseMeaning');
      prompt = <EnglishPrompt text={words.find((word) => word.id === exercise.prompt)?.en ?? exercise.prompt} />;
      control = (
        <ChoiceList
          options={exercise.options}
          answer={exercise.answer}
          english={false}
          pictureOf={vietnamesePicture}
          onCheck={check}
          random={random}
        />
      );
      break;
    case 'choose_english':
      instruction = t('lesson.chooseEnglish');
      prompt = <VietnamesePrompt text={exercise.prompt} />;
      control = (
        <ChoiceList
          options={exercise.options}
          answer={exercise.answer}
          english
          pictureOf={englishPicture}
          onCheck={check}
          random={random}
        />
      );
      break;
    case 'listen_choose':
      instruction = canListen ? t('lesson.listenChoose') : t('lesson.readChoose');
      prompt = canListen ? (
        <PromptCard>
          <ListenButton text={exercise.audio} testID="listen-exercise" withSlow />
        </PromptCard>
      ) : (
        <EnglishPrompt text={exercise.audio} testID="listen-text" />
      );
      control = (
        <ChoiceList
          options={exercise.options}
          answer={exercise.answer}
          english
          pictureOf={englishPicture}
          onCheck={check}
          random={random}
        />
      );
      break;
    case 'build_sentence':
      instruction = t('lesson.buildSentence');
      prompt = <VietnamesePrompt text={exercise.prompt} />;
      control = <BuildSentence exercise={exercise} answered={answered} onCheck={check} />;
      break;
    case 'type_answer':
      instruction = t('lesson.typeAnswer');
      prompt = <VietnamesePrompt text={exercise.prompt} />;
      control = <TypeAnswer exercise={exercise} answered={answered} onCheck={check} />;
      break;
    case 'speak':
      instruction = t('lesson.speak');
      prompt = (
        <PromptCard>
          <TaughtWord>{exercise.text}</TaughtWord>
          <ThemedText>{exercise.vi}</ThemedText>
          {canListen ? <ListenButton text={exercise.text} testID="listen-exercise" withSlow /> : null}
        </PromptCard>
      );
      control = <SpeakAnswer exercise={exercise} canListen={canListen} answered={answered} onCheck={check} />;
      break;
  }

  return (
    <View style={styles.step}>
      <View style={styles.body}>
        <ThemedText type="lead" role="heading" aria-level={2}>
          {instruction}
        </ThemedText>
        {prompt}
        {control}
      </View>
      {mark ? <Feedback exercise={exercise} mark={mark} motion={motion} onContinue={onContinue} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexGrow: 1, gap: Space.xl },
  body: { gap: Space.xl },
  sheet: {
    marginTop: 'auto',
    borderRadius: Radius.card,
    padding: Space.xl,
    gap: Space.lg,
    shadowOffset: Elevation.offset,
    shadowRadius: Elevation.radius,
    shadowOpacity: 1,
    elevation: Elevation.android,
  },
  prompt: { alignItems: 'center' },
  sheetText: { gap: Space.xs },
  sheetTitle: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  sheetIcon: {
    width: ICON_TILE,
    height: ICON_TILE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shrink: { flexShrink: 1, minWidth: 0 },
});
