// The short feedback sounds (design.md "Sounds"): a right answer, a wrong one, a finished lesson.
// Made by `npm run sounds` (scripts/sounds.ts) into assets/sounds/. They play beside the English
// recordings (src/audio/play.ts), never stopping them, and a sound that cannot play is skipped.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

export const sounds = {
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  celebrate: require('../../assets/sounds/celebrate.mp3'),
} as const satisfies Record<string, number>;

export type SoundName = keyof typeof sounds;

let current: AudioPlayer | null = null;

/** Plays a sound from the start, replacing the sound still playing. */
export function playSound(name: SoundName) {
  current?.remove();
  current = null;
  // Respects the iPhone's silent switch: the learner did not ask for this one.
  setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
  try {
    current = createAudioPlayer(sounds[name]);
    current.play();
  } catch {
    // No audio on this device: the feedback is still on screen.
    current = null;
  }
}
