import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';

type Props = {
  /** How much is done, 0 to 1. */
  value: number;
  fill: string;
  groove: string;
};

/** A thin bar filled to `value`; decorative, the text beside it says the same in words. */
export function Meter({ value, fill, groove }: Props) {
  const width = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` as const;
  return (
    <View style={[styles.groove, { backgroundColor: groove }]} aria-hidden>
      <View style={[styles.fill, { backgroundColor: fill, width }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  groove: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: Radius.pill },
});
