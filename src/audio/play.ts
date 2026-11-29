// English played aloud: the generated recording of a text (content/audio, bundled through
// src/audio/files.ts), or the device voice when the text has no file or the file cannot play.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { audioFiles } from '@/audio/files';
import { audioKey } from '@/audio/key';
import { speakEnglish, stopSpeaking, useCanSpeak } from '@/lesson/speech';

let current: AudioPlayer | null = null;

function fileFor(text: string, slow = false): number | undefined {
  const clips = audioFiles[audioKey(text)];
  return slow ? (clips?.slow ?? clips?.normal) : clips?.normal;
}

export function hasAudioFile(text: string): boolean {
  return fileFor(text) !== undefined;
}

/** Whether "Nghe chậm" can play the text: phrases and sentences have a slow clip, single words none. */
export function hasSlowAudioFile(text: string): boolean {
  return audioFiles[audioKey(text)]?.slow !== undefined;
}

/** Stops the clip and the device voice, so nothing plays over the next step or the microphone. */
export function stopEnglish() {
  current?.remove();
  current = null;
  stopSpeaking();
}

/**
 * Plays the text from the start, replacing whatever was playing. `slow` plays its slow clip
 * (phrases and sentences have one, rendered slower by the voice, never a rate change); a single
 * word plays as usual. The device voice stands in, slower for `slow`, when no file can play.
 */
export function playEnglish(text: string, { slow = false }: { slow?: boolean } = {}) {
  stopEnglish();
  const file = fileFor(text, slow);
  const speak = () => speakEnglish(text, { slow });
  if (file === undefined) {
    speak();
    return;
  }

  // Plays even with the iPhone's silent switch on: the learner pressed "Nghe" to hear it.
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  let player: AudioPlayer;
  try {
    player = createAudioPlayer(file);
  } catch {
    speak();
    return;
  }
  current = player;
  player.addListener('playbackStatusUpdate', (status) => {
    if (!status.error || current !== player) return;
    stopEnglish();
    speak();
  });
  player.play();
}

/** Whether "Nghe" can play the text: from its file, or with the device's English voice. */
export function useCanListen(text: string | undefined): boolean {
  const canSpeak = useCanSpeak();
  return text !== undefined && (hasAudioFile(text) || canSpeak);
}
