import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { IconTile } from '@/components/icon-tile';
import { ThemedText } from '@/components/themed-text';
import { Space, type HueName } from '@/constants/theme';

type Props = {
  icon: LucideIcon;
  title: string;
  /** 1: the screen's title, on a large tile; 2: a section heading. */
  level: 1 | 2;
  hue?: HueName;
};

/** A screen title or section heading led by its icon tile. */
export function IconHeading({ icon, title, level, hue = 'ink' }: Props) {
  return (
    <View style={styles.row}>
      <IconTile icon={icon} hue={hue} size={level === 1 ? 56 : 40} />
      <ThemedText type={level === 1 ? 'title' : 'heading'} role="heading" aria-level={level} style={styles.text}>
        {title}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  text: { flex: 1, minWidth: 0 },
});
