import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';

import { playEnglish, stopEnglish } from '@/audio/play';
import { playSound, sounds } from '@/audio/sounds';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
}));

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const create = jest.mocked(createAudioPlayer);
const { players } = jest.requireMock<typeof import('../../__mocks__/expo-audio')>('expo-audio');

beforeEach(() => {
  jest.clearAllMocks();
  players.length = 0;
});

afterEach(() => stopEnglish());

describe('playSound', () => {
  it('plays the file of each sound made by npm run sounds', () => {
    for (const name of ['correct', 'wrong', 'celebrate'] as const) {
      playSound(name);
      expect(create).toHaveBeenLastCalledWith(sounds[name]);
      expect(players.at(-1)?.play).toHaveBeenCalled();
    }
  });

  it('stays quiet under the iPhone silent switch, unlike the English the learner asked to hear', () => {
    playSound('correct');

    expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ playsInSilentMode: false }));
  });

  it('replaces the sound still playing, so two never overlap', () => {
    playSound('correct');
    playSound('celebrate');

    expect(players[0].remove).toHaveBeenCalled();
    expect(players[1].play).toHaveBeenCalled();
  });

  it('leaves the English recording playing', () => {
    playEnglish('Hello');
    jest.mocked(Speech.stop).mockClear();
    playSound('wrong');

    expect(players[0].remove).not.toHaveBeenCalled();
    expect(Speech.stop).not.toHaveBeenCalled();
  });

  it('is skipped without an error when no player can be made', () => {
    create.mockImplementationOnce(() => {
      throw new Error('no audio module');
    });

    expect(() => playSound('correct')).not.toThrow();
    expect(Speech.speak).not.toHaveBeenCalled();
  });
});
