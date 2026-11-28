import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { Picture } from '@/components/picture';
import { Tactile } from '@/components/tactile';
import { EnglishText, ThemedText } from '@/components/themed-text';
import { Radius, Space, type ThemeColors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';
import { shuffled } from '@/lesson/shuffle';

type Props = {
  options: string[];
  answer: string;
  /** The options are English (choose_english, listen_choose) or Vietnamese (choose_meaning). */
  english: boolean;
  onCheck: (correct: boolean) => void;
  /** The picture slug of an option that names a word with one. */
  pictureOf?: (option: string) => string | undefined;
  /** Orders the options; Math.random unless a test passes a seeded source. */
  random?: () => number;
};

const OPTION_PICTURE_SIZE = 40;
const BOUNCE_SCALE = 1.06;
const BOUNCE_HALF_MS = 90;

/** Scales once to 1.06 and back in 180 ms when `run` turns true; never with reduced motion. */
function useBounce(run: boolean) {
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!run || reduced) return;
    const timing = (toValue: number) =>
      Animated.timing(scale, {
        toValue,
        duration: BOUNCE_HALF_MS,
        easing: Easing.out(Easing.quad),
        // The JS driver: one short animation of one view, and the same values on web, native and in Jest.
        useNativeDriver: false,
      });
    const bounce = Animated.sequence([timing(BOUNCE_SCALE), timing(1)]);
    bounce.start();
    return () => bounce.stop();
  }, [run, reduced, scale]);
  return scale;
}

/** Face and lip of an option once answered: the right one in success, a wrong choice in danger. */
function answeredColours(theme: ThemeColors, isAnswer: boolean, isChosen: boolean) {
  if (isAnswer) return { backgroundColor: theme.success.tint, borderBottomColor: theme.success.base, opacity: 1 };
  if (isChosen) return { backgroundColor: theme.danger.tint, borderBottomColor: theme.danger.base, opacity: 1 };
  return null;
}

/**
 * Options as tactile cards, with a picture where the option's word has one; the first tap is
 * the answer, then the right one is marked (and bounces when it was the choice).
 * Shuffled once per showing, since the content often lists the answer first.
 */
export function ChoiceList({ options, answer, english, onCheck, pictureOf, random }: Props) {
  const theme = useTheme();
  const [shown] = useState(() => shuffled(options, random));
  const [chosen, setChosen] = useState<string | null>(null);
  const answered = chosen !== null;
  // When some options have pictures, the others keep an empty slot so all texts line up.
  const pictured = shown.some((option) => pictureOf?.(option) !== undefined);
  const scale = useBounce(chosen === answer);

  function choose(option: string) {
    if (answered) return;
    setChosen(option);
    onCheck(option === answer);
  }

  return (
    <View style={styles.list}>
      {shown.map((option, index) => {
        const isAnswer = option === answer;
        const picture = pictureOf?.(option);
        const textStyle = answered && isAnswer ? { color: theme.success.text } : null;
        return (
          <Animated.View
            key={option}
            testID={`bounce-${option}`}
            style={isAnswer ? { transform: [{ scale }] } : null}>
            <Tactile
              tone="neutral"
              disabled={answered}
              onPress={() => choose(option)}
              testID={`option-${index}`}
              style={[styles.option, answered && answeredColours(theme, isAnswer, option === chosen)]}>
              {picture ? (
                <Picture slug={picture} size={OPTION_PICTURE_SIZE} />
              ) : pictured ? (
                <View style={styles.pictureSlot} />
              ) : null}
              {english ? (
                <EnglishText type="lead" style={[styles.text, textStyle]}>
                  {option}
                </EnglishText>
              ) : (
                <ThemedText type="lead" accessibilityLanguage="vi" style={[styles.text, textStyle]}>
                  {option}
                </ThemedText>
              )}
            </Tactile>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Space.md },
  option: {
    // A picture and its padding; above the 48 px touch target.
    minHeight: OPTION_PICTURE_SIZE + 2 * Space.md,
    borderRadius: Radius.control,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  text: { flexShrink: 1, minWidth: 0 },
  pictureSlot: { width: OPTION_PICTURE_SIZE },
});
