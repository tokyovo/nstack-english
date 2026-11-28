import { StyleSheet, View } from 'react-native';

import { GridCard } from '@/components/grid-card';
import { ListenButton } from '@/components/lesson/listen-button';
import { Picture } from '@/components/picture';
import { EnglishText, ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import type { Word } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { useCanSpeak } from '@/lesson/speech';

const WORD_PICTURE_SIZE = 120;

/** A new word on the notebook grid: the English in purple ink, the Vietnamese below it. */
export function WordCard({ word }: { word: Word }) {
  const canSpeak = useCanSpeak();
  const theme = useTheme();

  return (
    <View style={styles.step}>
      <ThemedText type="heading" role="heading" aria-level={2}>
        {t('lesson.newWord')}
      </ThemedText>
      <GridCard testID="word-card">
        {word.picture ? <Picture slug={word.picture} size={WORD_PICTURE_SIZE} /> : null}
        <EnglishText type="word">{word.en}</EnglishText>
        <ThemedText type="lead">{word.vi}</ThemedText>
        {canSpeak ? <ListenButton text={word.audio ?? word.en} testID="listen-word" /> : null}
      </GridCard>
      {word.example ? (
        <View style={[styles.example, { borderColor: theme.line }]}>
          <ThemedText type="meta">{t('lesson.example')}</ThemedText>
          <EnglishText style={{ color: theme.ink.text }}>{word.example.en}</EnglishText>
          <ThemedText>{word.example.vi}</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: Space.lg },
  example: { gap: Space.xs, paddingTop: Space.md, borderTopWidth: 1 },
});
