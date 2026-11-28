// English played aloud: the generated recording of a text (content/audio, bundled through
// src/audio/files.ts), or the device voice when the text has no file or the file cannot play.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { audioFiles } from '@/audio/files';
import { audioKey } from '@/audio/key';
import { speakEnglish, stopSpeaking, useCanSpeak } from '@/lesson/speech';

let current: AudioPlayer | null = null;

function fileFor(text: string): number | undefined {
  return audioFiles[audioKey(text)];
}

export function hasAudioFile(text: string): boolean {
  return fileFor(text) !== undefined;
}

/** Stops the clip and the device voice, so nothing plays over the next step or the microphone. */
export function stopEnglish() {
  current?.remove();
  current = null;
  stopSpeaking();
}

/** Plays the text from the start, replacing whatever was playing. */
export function playEnglish(text: string) {
  stopEnglish();
  const file = fileFor(text);
  if (file === undefined) {
    speakEnglish(text);
    return;
  }

  // Plays even with the iPhone's silent switch on: the learner pressed "Nghe" to hear it.
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  let player: AudioPlayer;
  try {
    player = createAudioPlayer(file);
  } catch {
    speakEnglish(text);
    return;
  }
  current = player;
  player.addListener('playbackStatusUpdate', (status) => {
    if (!status.error || current !== player) return;
    stopEnglish();
    speakEnglish(text);
  });
  player.play();
}

/** Whether "Nghe" can play the text: from its file, or with the device's English voice. */
export function useCanListen(text: string | undefined): boolean {
  const canSpeak = useCanSpeak();
  return text !== undefined && (hasAudioFile(text) || canSpeak);
}
