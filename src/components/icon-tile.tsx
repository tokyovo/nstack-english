import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Radius, type HueName } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  icon: LucideIcon;
  /** The tile's colour: the track's, ink where no track applies, success or danger for a state. */
  hue: HueName;
  /** Side of the tile in px; the icon is half of it. */
  size?: number;
};

/** A Lucide icon in white on a coloured rounded tile (design.md). Decorative: text beside it names it. */
export function IconTile({ icon: Icon, hue, size = 48 }: Props) {
  const theme = useTheme();
  return (
    <View
      aria-hidden
      accessible={false}
      style={[styles.tile, { width: size, height: size, backgroundColor: theme[hue].fill }]}>
      <Icon color={theme.onFill} size={size / 2} strokeWidth={2.25} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: Radius.control, alignItems: 'center', justifyContent: 'center' },
});
