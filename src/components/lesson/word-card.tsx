import { StyleSheet, View } from 'react-native';

import { useCanListen } from '@/audio/play';
import { GridCard } from '@/components/grid-card';
import { useLessonHue } from '@/components/lesson/lesson-hue';
import { ListenButton } from '@/components/lesson/listen-button';
import { Picture } from '@/components/picture';
import { EnglishText, ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { wordAudio, type Word } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const WORD_PICTURE_SIZE = 144;

/** A new word on the lesson-tinted notebook grid: picture, the English in the deep colour, the Vietnamese. */
export function WordCard({ word }: { word: Word }) {
  const heard = wordAudio(word);
  const canListen = useCanListen(heard);
  const canListenToExample = useCanListen(word.example?.en);
  const theme = useTheme();
  const hueName = useLessonHue();
  const hue = theme[hueName];

  return (
    <View style={styles.step}>
      <ThemedText type="heading" role="heading" aria-level={2}>
        {t('lesson.newWord')}
      </ThemedText>
      <GridCard testID="word-card" hue={hueName} style={styles.card}>
        {word.picture ? <Picture slug={word.picture} size={WORD_PICTURE_SIZE} style={styles.picture} /> : null}
        <EnglishText type="word" style={[styles.centred, { color: hue.text }]}>
          {word.en}
        </EnglishText>
        <ThemedText type="lead" style={styles.centred}>
          {word.vi}
        </ThemedText>
        {canListen ? <ListenButton text={heard} testID="listen-word" withSlow style={styles.listen} /> : null}
      </GridCard>
      {word.example ? (
        <View style={styles.example}>
          <ThemedText type="meta">{t('lesson.example')}</ThemedText>
          <EnglishText style={{ color: hue.text }}>{word.example.en}</EnglishText>
          <ThemedText>{word.example.vi}</ThemedText>
          {canListenToExample ? (
            <ListenButton
              text={word.example.en}
              testID="listen-example"
              hint={t('lesson.listenExampleHint')}
              withSlow
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: Space.lg },
  card: { alignItems: 'center' },
  picture: { marginBottom: Space.sm },
  centred: { textAlign: 'center' },
  listen: { alignSelf: 'center', marginTop: Space.sm },
  example: { gap: Space.xs },
});
