import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';

import { audioFiles } from '@/audio/files';
import { hasAudioFile, playEnglish, stopEnglish } from '@/audio/play';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
}));

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const create = jest.mocked(createAudioPlayer);
const { players } = jest.requireMock<typeof import('../../__mocks__/expo-audio')>('expo-audio');

/** "Hello" is rendered in content/audio as 63f0bfacf2c00f6b.mp3. */
const helloAsset = audioFiles['63f0bfacf2c00f6b'].normal;
/** "How are you?" has a clip and a slow clip (ad232adbc983f521.mp3, ad232adbc983f521-slow.mp3). */
const howAreYou = audioFiles['ad232adbc983f521'];
const notInTheCourse = 'A sentence the course never says.';

beforeEach(() => {
  jest.clearAllMocks();
  players.length = 0;
});

afterEach(() => stopEnglish());

describe('playEnglish', () => {
  it('plays the generated file of a text and does not use the device voice', () => {
    playEnglish('Hello');

    expect(create).toHaveBeenCalledWith(helloAsset);
    expect(players[0].play).toHaveBeenCalled();
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('finds the file of a text with spaces around it', () => {
    playEnglish('  Hello ');

    expect(create).toHaveBeenCalledWith(helloAsset);
  });

  it('speaks the text with the device voice when it has no file', () => {
    playEnglish(notInTheCourse);

    expect(create).not.toHaveBeenCalled();
    expect(Speech.speak).toHaveBeenCalledWith(notInTheCourse, expect.objectContaining({ language: 'en-US' }));
  });

  it('speaks the text with the device voice when the file fails to play', () => {
    playEnglish('Hello');
    players[0].report({ error: 'Playback error (code 4)' });

    expect(Speech.speak).toHaveBeenCalledTimes(1);
    expect(Speech.speak).toHaveBeenCalledWith('Hello', expect.objectContaining({ language: 'en-US' }));
  });

  it('falls back only once when the player reports the error again', () => {
    playEnglish('Hello');
    players[0].report({ error: 'Playback error (code 4)' });
    players[0].report({ error: 'Playback error (code 4)' });

    expect(Speech.speak).toHaveBeenCalledTimes(1);
  });

  it('speaks the text with the device voice when no player can be made', () => {
    create.mockImplementationOnce(() => {
      throw new Error('no audio module');
    });

    playEnglish('Hello');

    expect(Speech.speak).toHaveBeenCalledWith('Hello', expect.objectContaining({ language: 'en-US' }));
  });

  it('does not speak on a status without an error', () => {
    playEnglish('Hello');
    players[0].report({ error: null });

    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('restarts the clip on a second press, so two never play at once', () => {
    playEnglish('Hello');
    playEnglish('Hello');

    expect(players[0].remove).toHaveBeenCalled();
    expect(players[1].play).toHaveBeenCalled();
  });

  it('ignores an error from a clip that was already replaced', () => {
    playEnglish('Hello');
    playEnglish('Hello');
    players[0].report({ error: 'Playback error (code 4)' });

    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('plays the slow clip of a sentence when asked to play it slowly', () => {
    playEnglish('How are you?', { slow: true });

    expect(create).toHaveBeenCalledWith(howAreYou.slow);
    expect(howAreYou.slow).not.toBe(howAreYou.normal);
  });

  it('plays the normal clip of a sentence when not asked to play it slowly', () => {
    playEnglish('How are you?');

    expect(create).toHaveBeenCalledWith(howAreYou.normal);
  });

  it('plays the normal clip of a single word asked to play slowly, since a word has no slow clip', () => {
    playEnglish('Hello', { slow: true });

    expect(create).toHaveBeenCalledWith(helloAsset);
  });

  it('plays in silent mode on iOS', () => {
    playEnglish('Hello');

    expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ playsInSilentMode: true }));
  });
});

describe('stopEnglish', () => {
  it('stops the playing clip and the device voice', () => {
    playEnglish('Hello');
    stopEnglish();

    expect(players[0].remove).toHaveBeenCalled();
    expect(Speech.stop).toHaveBeenCalled();
  });
});

describe('hasAudioFile', () => {
  it('is true for a text of the course and false for any other', () => {
    expect(hasAudioFile('Hello')).toBe(true);
    expect(hasAudioFile(notInTheCourse)).toBe(false);
  });
});
