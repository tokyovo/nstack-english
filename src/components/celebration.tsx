import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { playSound } from '@/audio/sounds';
import { GridCard } from '@/components/grid-card';
import { ThemedText } from '@/components/themed-text';
import { Fonts, FontSize, GridCell, Space, type HueName } from '@/constants/theme';
import { useMotionPreference } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

const BURST_MS = 1600;
const COUNT_MS = 1000;
const SQUARES = 16;
const OUTLINE = 2;
// How far the side squares drift down as they fade, so the burst seems to settle.
const FALL = 32;
// How far the squares may rise above the text and move out beside it: the card's padding.
const UP = 20;
const ASIDE = 20;

type Box = { width: number; height: number };

/** A square at one moment of the burst: its centre in the text block's coordinates, in px. */
export type SquareFrame = { x: number; y: number; scale: number; opacity: number; rotate: number };

/** The progress values where a square's path bends; between them every value moves linearly. */
const BENDS = [0, 0.15, 0.5, 0.6, 1];

/** 0 to 1 along the way out: most of it in the first half, as if thrown. */
const along = (progress: number) => (progress < 0.5 ? progress * 1.7 : 0.85 + (progress - 0.5) * 0.3);
const settle = (progress: number) => Math.max(0, progress - 0.5) * 2;
const grow = (progress: number) =>
  progress < 0.15 ? 0.3 + (progress / 0.15) * 0.7 : 1 - ((progress - 0.15) / 0.85) * 0.2;
const fade = (progress: number) => (progress < 0.6 ? 1 : 1 - (progress - 0.6) / 0.4);

/**
 * Square `index` of the burst at `progress` (0 to 1), around a text block of size `box` (all the
 * text in the card). Half the squares fan out along the band above the block, a quarter slide down
 * the band left of it and a quarter down the band right of it, so none crosses any words: a
 * square's centre stays half a square outside the block on its side, and a square never grows past
 * one square. The bands are narrow (the card's padding), so the paths are flat.
 */
export function burstSquare(index: number, progress: number, box: Box): SquareFrame {
  const out = along(progress);
  const common = {
    scale: grow(progress),
    opacity: fade(progress),
    rotate: (index % 2 ? 1 : -1) * (90 + ((index * 23) % 180)) * progress,
  };
  if (index % 2 === 0) {
    // Up and out to either side, from the middle of the top edge.
    const angle = Math.PI + ((index / 2 + 0.5) / (SQUARES / 2)) * Math.PI;
    const distance = 96 + ((index * 37) % 64);
    return {
      ...common,
      x: box.width / 2 + Math.cos(angle) * distance * out,
      y: -GridCell / 2 + Math.sin(angle) * UP * out,
    };
  }
  // Down a side, from its top corner, each a little further down and out than the one before.
  const left = index % 4 === 1;
  const nth = Math.floor(index / 4);
  const aside = GridCell / 2 + ((nth + 1) / 4) * ASIDE * out;
  return {
    ...common,
    x: left ? -aside : box.width + aside,
    y: -GridCell / 2 + ((nth + 1) / 4) * box.height * out + FALL * settle(progress),
  };
}

/** Square `index`'s animated style, driven by `progress`: built once per text block, not per frame. */
function squareStyle(index: number, progress: Animated.Value, box: Box) {
  const frames = BENDS.map((at) => burstSquare(index, at, box));
  const track = (value: (frame: SquareFrame) => number) =>
    progress.interpolate({ inputRange: BENDS, outputRange: frames.map(value) });
  return {
    opacity: track((frame) => frame.opacity),
    transform: [
      { translateX: track((frame) => frame.x - GridCell / 2) },
      { translateY: track((frame) => frame.y - GridCell / 2) },
      {
        rotate: progress.interpolate({
          inputRange: BENDS,
          outputRange: frames.map((frame) => `${frame.rotate}deg`),
        }),
      },
      { scale: track((frame) => frame.scale) },
    ],
  };
}

type BurstProps = { progress: Animated.Value; colours: readonly string[]; box: Box };

/** Notebook squares flying out around the text block and fading, as `progress` runs from 0 to 1. */
const Burst = memo(function Burst({ progress, colours, box }: BurstProps) {
  const motion = useMemo(
    () => Array.from({ length: SQUARES }, (_, i) => squareStyle(i, progress, box)),
    [progress, box],
  );
  return (
    <View
      testID="burst"
      style={styles.burst}
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants">
      {motion.map((style, i) => {
        const colour = colours[i % colours.length];
        return (
          <Animated.View
            key={i}
            testID="burst-square"
            style={[
              styles.square,
              i % 3 !== 0 ? { backgroundColor: colour } : { borderColor: colour, borderWidth: OUTLINE },
              style,
            ]}
          />
        );
      })}
    </View>
  );
});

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
  const [box, setBox] = useState<Box | null>(null);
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
  const colours = useMemo(() => burst.flatMap((name) => [theme[name].base, theme[name].deep]), [burst, theme]);

  function onTextLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setBox((old) => (old?.width === width && old.height === height ? old : { width, height }));
  }

  return (
    <Pressable
      testID="celebration"
      onPress={() => setSkipped(true)}
      accessible={false}
      focusable={false}>
      <GridCard hue={hue} style={styles.card}>
        {/* All the card's text as one block, measured so the squares fly around it, never over it. */}
        <View testID="celebration-text" style={styles.text} onLayout={onTextLayout}>
          {/* First, so the squares fly behind the words and stay inside the notebook card. */}
          {animate && !burstOver && box ? <Burst progress={progress} colours={colours} box={box} /> : null}
          <ThemedText testID="words-count" style={[styles.count, { color: colour }]}>
            {/* 0 until the motion setting is read, so the count never shows its end and then restarts. */}
            {motion === 'unknown' && !skipped ? 0 : animate ? counted : count}
          </ThemedText>
          <ThemedText type="label" style={{ color: colour }}>
            {label}
          </ThemedText>
          {children}
        </View>
      </GridCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  // The card's gap, kept between the lines inside the block.
  text: { alignItems: 'center', gap: Space.sm },
  count: {
    fontFamily: Fonts.extraBold,
    fontSize: FontSize.result,
    lineHeight: 68,
    fontVariant: ['tabular-nums'],
  },
  // A point at the text block's top left: the squares are placed from it and fly out of it.
  burst: { position: 'absolute', left: 0, top: 0 },
  square: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: GridCell,
    height: GridCell,
    borderRadius: 3,
  },
});
