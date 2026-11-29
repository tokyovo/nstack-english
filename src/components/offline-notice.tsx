import { CloudOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Notice } from '@/components/notice';
import { MaxContentWidth, Space } from '@/constants/theme';
import { t } from '@/i18n';
import { useSyncState } from '@/sync/use-sync';

/**
 * A quiet ink-tinted notice above every screen while a signed-in learner's progress cannot reach
 * the server: the device is offline, or the server refused it (the app tries again on the next
 * screen). The status region is always there, so screen readers announce the notice when it appears.
 */
export function OfflineNotice() {
  const insets = useSafeAreaInsets();
  const state = useSyncState();
  const message = state === 'offline' ? t('sync.offline') : state === 'failed' ? t('sync.failed') : undefined;

  return (
    <View role="status" style={message !== undefined && [styles.bar, { paddingTop: insets.top + Space.sm }]}>
      {message !== undefined && (
        <View style={styles.column}>
          <Notice icon={CloudOff} hue="ink" message={message} testID="offline-notice" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center' },
  // Lines up with the screens' content column below it.
  column: { width: '100%', maxWidth: MaxContentWidth.narrow, paddingHorizontal: Space.xl },
});
