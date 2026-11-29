import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Space, type HueName } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

const GROW_MS = 200;
const BAR_HEIGHT = 12;
const STRIPE_HEIGHT = 3;

type Props = {
  label: string;
  /** Steps filled, of `total`. */
  current: number;
  total: number;
  /** The fill: the lesson's track colour, ink where none applies. */
  hue?: HueName;
};

/** Where the learner is in a lesson or review: `label` above a bar that grows to current/total. */
export function StepBar({ label, current, total, hue = 'ink' }: Props) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const fraction = total > 0 ? current / total : 0;
  const [shown] = useState(() => new Animated.Value(fraction));

  useEffect(() => {
    if (reduced) {
      shown.setValue(fraction);
      return;
    }
    // Width cannot run on the native driver.
    const grow = Animated.timing(shown, {
      toValue: fraction,
      duration: GROW_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    grow.start();
    return () => grow.stop();
  }, [fraction, reduced, shown]);

  const width = shown.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.stepBar}>
      <ThemedText type="meta">{label}</ThemedText>
      <View
        accessible
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        style={[styles.track, { backgroundColor: theme.line }]}>
        <Animated.View testID="progress-fill" style={[styles.fill, { backgroundColor: theme[hue].base, width }]}>
          <View style={[styles.stripe, { backgroundColor: theme.onFill }]} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepBar: { gap: Space.xs },
  track: { height: BAR_HEIGHT, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: BAR_HEIGHT, borderRadius: Radius.pill, paddingHorizontal: Space.sm, paddingTop: STRIPE_HEIGHT },
  // The lighter highlight along the top of the fill.
  stripe: { height: STRIPE_HEIGHT, borderRadius: Radius.pill, opacity: 0.35 },
});
