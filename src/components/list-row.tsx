import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Tactile } from '@/components/tactile';
import { MinTouchTarget, Radius, Space } from '@/constants/theme';

type ListRowProps = {
  href: Href;
  /** The whole row is read as one link with this name. */
  accessibilityLabel: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A neutral card on a lip that opens another screen. */
export function ListRow({ href, accessibilityLabel, testID, style, children }: ListRowProps) {
  return (
    <Link href={href} asChild>
      <Tactile
        tone="neutral"
        role="link"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={StyleSheet.flatten([styles.row, style])}>
        {children}
      </Tactile>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    borderRadius: Radius.card,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.lg,
    gap: Space.xs,
  },
});
