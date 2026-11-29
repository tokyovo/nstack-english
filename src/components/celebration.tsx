import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { playSound } from '@/audio/sounds';
import { GridCard } from '@/components/grid-card';
import { ThemedText } from '@/components/themed-text';
import { Fonts, FontSize, GridCell, type HueName } from '@/constants/theme';
import { useMotionPreference } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

const BURST_MS = 1600;
const COUNT_MS = 1000;
const SQUARES = 16;
const OUTLINE = 2;
// How far the squares drift down as they fade, so the burst seems to settle.
const FALL = 32;

/** Where each ô-ly square flies to from the centre: fixed, so every result bursts the same way. */
const squares = Array.from({ length: SQUARES }, (_, i) => {
  const angle = (i / SQUARES) * 2 * Math.PI + (i % 2) * 0.25;
  const distance = 96 + ((i * 37) % 64);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    turn: (i % 2 ? 1 : -1) * (90 + ((i * 23) % 180)),
    filled: i % 3 !== 0,
  };
});

/** Notebook squares flying out from the centre and fading, as `progress` runs from 0 to 1. */
function Burst({ progress, colours }: { progress: Animated.Value; colours: readonly string[] }) {
  const along = (to: number, end: number = to) =>
    progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, to * 0.85, end] });
  const opacity = progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] });
  const scale = progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.3, 1, 0.8] });
  return (
    <View
      testID="burst"
      style={styles.burst}
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants">
      {squares.map((square, i) => {
        const colour = colours[i % colours.length];
        return (
          <Animated.View
            key={i}
            style={[
              styles.square,
              square.filled ? { backgroundColor: colour } : { borderColor: colour, borderWidth: OUTLINE },
              {
                opacity,
                transform: [
                  { translateX: along(square.x) },
                  { translateY: along(square.y, square.y + FALL) },
                  { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${square.turn}deg`] }) },
                  { scale },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

type Props = {
  /** Tints the card and the number: the lesson's track colour, or ink for a review. */
  hue: HueName;
  /** The colours the squares take: the lesson's track, or every track for a review. */
  burst: readonly HueName[];
  /** The words learned (or reviewed), counted up from 0. */
  count: number;
  /** What the number counts, shown under it. */
  label: string;
  children?: ReactNode;
};

/**
 * The top of a result (design.md "Feedback"): a rising sound, a 1.6 s burst of ô-ly squares and a
 * count-up of the words. A tap cuts the burst and the count-up, not the sound; with reduced motion
 * there is no burst and the number is simply there.
 */
export function Celebration({ hue, burst, count, label, children }: Props) {
  const theme = useTheme();
  const motion = useMotionPreference();
  const [skipped, setSkipped] = useState(false);
  const [burstOver, setBurstOver] = useState(false);
  const [counted, setCounted] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));
  const [counter] = useState(() => new Animated.Value(0));
  const animate = motion === 'full' && !skipped;

  useEffect(() => playSound('celebrate'), []);

  useEffect(() => {
    if (!animate) return;
    const listener = counter.addListener(({ value }) => setCounted(Math.round(value)));
    // The JS driver, as the other animations: the same values on web, native and in Jest.
    const run = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: BURST_MS, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(counter, {
        toValue: count,
        duration: COUNT_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]);
    run.start(({ finished }) => finished && setBurstOver(true));
    return () => {
      run.stop();
      counter.removeListener(listener);
    };
  }, [animate, count, counter, progress]);

  const colour = theme[hue].text;
  return (
    <Pressable
      testID="celebration"
      onPress={() => setSkipped(true)}
      accessible={false}
      focusable={false}>
      <GridCard hue={hue} style={styles.card}>
        {/* First, so the squares fly behind the words and stay inside the notebook card. */}
        {animate && !burstOver ? (
          <Burst progress={progress} colours={burst.flatMap((name) => [theme[name].base, theme[name].deep])} />
        ) : null}
        <ThemedText testID="words-count" style={[styles.count, { color: colour }]}>
          {/* 0 until the motion setting is read, so the count never shows its end and then restarts. */}
          {motion === 'unknown' && !skipped ? 0 : animate ? counted : count}
        </ThemedText>
        <ThemedText type="label" style={{ color: colour }}>
          {label}
        </ThemedText>
        {children}
      </GridCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  count: {
    fontFamily: Fonts.extraBold,
    fontSize: FontSize.result,
    lineHeight: 68,
    fontVariant: ['tabular-nums'],
  },
  burst: StyleSheet.absoluteFill,
  square: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: GridCell,
    height: GridCell,
    marginLeft: -GridCell / 2,
    marginTop: -GridCell / 2,
    borderRadius: 3,
  },
});
