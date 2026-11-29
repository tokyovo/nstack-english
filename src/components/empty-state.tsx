import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Picture } from '@/components/picture';
import { ThemedText } from '@/components/themed-text';
import { Radius, Space, type HueName } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** A Fluent Emoji 3D slug from src/pictures/illustrations.ts. */
  picture: string;
  title: string;
  /** The heading level: 1 when the state is the whole screen (not found), else under the screen's headings. */
  level?: 1 | 2 | 3;
  /** What to do next. */
  hint?: string;
  /** The tint behind the picture: the track's colour, or ink where no track applies. */
  hue?: HueName;
  /** The next action, such as a button home. */
  children?: ReactNode;
};

/** An empty list or a missing page: a picture on a tinted disc, what happened, and what to do next. */
export function EmptyState({ picture, title, level = 2, hint, hue = 'ink', children }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.state}>
      <View style={[styles.disc, { backgroundColor: theme[hue].tint }]}>
        <Picture slug={picture} size={PICTURE_SIZE} />
      </View>
      <View style={styles.text}>
        <ThemedText type={headingType[level]} role="heading" aria-level={level} style={styles.centred}>
          {title}
        </ThemedText>
        {hint && <ThemedText style={styles.centred}>{hint}</ThemedText>}
      </View>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const headingType = { 1: 'title', 2: 'heading', 3: 'label' } as const;

const PICTURE_SIZE = 96;

const styles = StyleSheet.create({
  state: { alignItems: 'center', gap: Space.xl, paddingVertical: Space.xl },
  disc: {
    width: PICTURE_SIZE + Space.xxxl,
    height: PICTURE_SIZE + Space.xxxl,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { gap: Space.sm, alignSelf: 'stretch' },
  centred: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: Space.md },
});
