import { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { playEnglish, stopEnglish } from '@/audio/play';
import { ActionButton } from '@/components/lesson/action-button';
import { t } from '@/i18n';

type Props = { text: string; testID?: string; hint?: string; style?: StyleProp<ViewStyle> };

/**
 * Plays the English text, restarting it on a second press; leaving the step stops it.
 * Render it only when useCanListen(text) is true.
 */
export function ListenButton({ text, testID, hint = t('lesson.listenHint'), style }: Props) {
  useEffect(() => stopEnglish, [text]);

  return (
    <ActionButton
      kind="secondary"
      label={t('lesson.listen')}
      accessibilityHint={hint}
      onPress={() => playEnglish(text)}
      testID={testID}
      style={[styles.listen, style]}
    />
  );
}

const styles = StyleSheet.create({
  listen: { alignSelf: 'flex-start', minWidth: 120 },
});
