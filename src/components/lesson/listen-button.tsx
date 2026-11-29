import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { hasSlowAudioFile, playEnglish, stopEnglish } from '@/audio/play';
import { ActionButton } from '@/components/lesson/action-button';
import { Space } from '@/constants/theme';
import { t } from '@/i18n';

type Props = {
  text: string;
  testID?: string;
  hint?: string;
  /** Also offers "Nghe chậm" when the text has a slow clip (phrases and sentences; a single word has none). */
  withSlow?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Plays the English text, restarting it on a second press; leaving the step stops it.
 * "Nghe chậm" plays the slow clip the voice rendered slower, never the clip at a lower rate.
 * Render it only when useCanListen(text) is true.
 */
export function ListenButton({ text, testID, hint = t('lesson.listenHint'), withSlow = false, style }: Props) {
  useEffect(() => stopEnglish, [text]);
  const slow = withSlow && hasSlowAudioFile(text);

  const listen = (
    <ActionButton
      kind="secondary"
      label={t('lesson.listen')}
      accessibilityHint={hint}
      onPress={() => playEnglish(text)}
      testID={testID}
      style={[styles.listen, slow ? null : style]}
    />
  );
  if (!slow) return listen;

  return (
    <View style={[styles.pair, style]}>
      {listen}
      <ActionButton
        kind="secondary"
        label={t('lesson.listenSlow')}
        accessibilityHint={t('lesson.listenSlowHint')}
        onPress={() => playEnglish(text, { slow: true })}
        testID={testID && `${testID}-slow`}
        style={styles.listen}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listen: { alignSelf: 'flex-start', minWidth: 120 },
  pair: { alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
});
