import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Picture } from '@/components/picture';
import { Radius, type HueName } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { hue: HueName; /** Side of the tile in px. */ size?: number } & (
  | { /** A Lucide icon, drawn in white on the hue's fill. */ icon: LucideIcon }
  | { /** A Fluent picture slug, drawn on the hue's tint. */ picture: string }
);

/** A rounded coloured square holding a UI icon or a picture; decorative, its row names it. */
export function IconTile({ hue, size = 48, ...content }: Props) {
  const theme = useTheme();
  const colours = theme[hue];
  const tile = { width: size, height: size };

  if ('picture' in content) {
    return (
      <View style={[styles.tile, tile, { backgroundColor: colours.tint }]} aria-hidden accessible={false}>
        <Picture slug={content.picture} size={Math.round(size * 0.72)} />
      </View>
    );
  }
  const Icon = content.icon;
  return (
    <View style={[styles.tile, tile, { backgroundColor: colours.fill }]} aria-hidden accessible={false}>
      <Icon color={theme.onFill} size={Math.round(size * 0.5)} strokeWidth={2.25} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
