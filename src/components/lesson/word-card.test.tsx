import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { audioFiles } from '@/audio/files';
import { audioKey } from '@/audio/key';
import { LessonHue } from '@/components/lesson/lesson-hue';
import { WordCard } from '@/components/lesson/word-card';
import { Colors } from '@/constants/theme';
import type { Word } from '@/content';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(),
  VoiceQuality: jest.requireActual('expo-speech/build/Speech.types').VoiceQuality,
}));

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const { players } = jest.requireMock<typeof import('../../../__mocks__/expo-audio')>('expo-audio');
const voices = jest.mocked(Speech.getAvailableVoicesAsync);
const englishVoice = { identifier: 'en-us-1', name: 'Samantha', quality: Speech.VoiceQuality.Default, language: 'en-US' };

const myNameIs: Word = {
  id: 'everyday-a0-u1-my-name-is',
  en: 'My name is ...',
  vi: 'Tên tôi là ...',
  audio: 'My name is',
  example: { en: 'My name is Nam.', vi: 'Tên tôi là Nam.' },
};

async function renderCard(word: Word) {
  await render(<WordCard word={word} />);
  // Let the voice check settle.
  await act(() => Promise.resolve());
}

/** A word the course does not have, so it has no generated recording. */
const notInTheCourse: Word = { id: 'test-zebra', en: 'zebra crossing', vi: 'vạch kẻ đường' };

beforeEach(() => {
  jest.clearAllMocks();
  players.length = 0;
});

describe('Word card', () => {
  it('shows the English, its Vietnamese meaning and the example', async () => {
    voices.mockResolvedValue([]);
    await renderCard(myNameIs);

    expect(screen.getByText('My name is ...')).toBeOnTheScreen();
    expect(screen.getByText('Tên tôi là ...')).toBeOnTheScreen();
    expect(screen.getByText('My name is Nam.')).toBeOnTheScreen();
    expect(screen.getByText('Tên tôi là Nam.')).toBeOnTheScreen();
  });

  it('plays the recording of the audio text on "Nghe", even where the device has no English voice', async () => {
    voices.mockResolvedValue([]);
    await renderCard(myNameIs);

    await fireEvent.press(screen.getByTestId('listen-word'));

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('My name is')].normal);
    expect(players[0].play).toHaveBeenCalled();
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('plays the recording of the English itself when the word has no audio text', async () => {
    voices.mockResolvedValue([]);
    await renderCard({ id: 'everyday-a0-u1-hello', en: 'Hello', vi: 'Xin chào' });

    await fireEvent.press(screen.getByTestId('listen-word'));

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('Hello')].normal);
  });

  it('plays the recording of the example sentence on its own "Nghe"', async () => {
    voices.mockResolvedValue([]);
    await renderCard(myNameIs);

    await fireEvent.press(screen.getByTestId('listen-example'));

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('My name is Nam.')].normal);
  });

  it('plays the slow clip of the example sentence on "Nghe chậm"', async () => {
    voices.mockResolvedValue([]);
    await renderCard(myNameIs);

    await fireEvent.press(screen.getByTestId('listen-example-slow'));

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('My name is Nam.')].slow);
    expect(players[0].setPlaybackRate).not.toHaveBeenCalled();
  });

  it('has no "Nghe chậm" for a single word, which has no slow clip', async () => {
    voices.mockResolvedValue([englishVoice]);
    await renderCard({ id: 'everyday-a0-u1-hello', en: 'Hello', vi: 'Xin chào' });

    expect(screen.getByRole('button', { name: 'Nghe' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Nghe chậm' })).toBeNull();
  });

  it('has no "Nghe chậm" for a text with no recording, even with an English voice', async () => {
    voices.mockResolvedValue([englishVoice]);
    await renderCard({ ...notInTheCourse, example: { en: 'The zebra crossing is over there.', vi: 'Vạch kẻ đường ở đằng kia.' } });

    expect(screen.getAllByRole('button', { name: 'Nghe' })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Nghe chậm' })).toBeNull();
  });

  it('stops the recording when the card is left', async () => {
    voices.mockResolvedValue([]);
    await renderCard(myNameIs);
    await fireEvent.press(screen.getByTestId('listen-word'));

    await screen.unmount();

    expect(players[0].remove).toHaveBeenCalled();
  });

  it('speaks a word with no recording in US English with the device voice', async () => {
    voices.mockResolvedValue([englishVoice]);
    await renderCard(notInTheCourse);

    await fireEvent.press(screen.getByRole('button', { name: 'Nghe' }));

    expect(Speech.speak).toHaveBeenCalledWith('zebra crossing', expect.objectContaining({ language: 'en-US' }));
  });

  it('hides "Nghe" and still shows the text of a word with no recording and no English voice', async () => {
    voices.mockResolvedValue([{ ...englishVoice, language: 'vi-VN' }]);
    await renderCard(notInTheCourse);

    expect(screen.queryByRole('button', { name: 'Nghe' })).toBeNull();
    expect(screen.getByText('zebra crossing')).toBeOnTheScreen();
  });

  it('hides "Nghe" of a word with no recording when speech fails to report its voices', async () => {
    voices.mockRejectedValue(new Error('no speech engine'));
    await renderCard(notInTheCourse);

    expect(screen.queryByRole('button', { name: 'Nghe' })).toBeNull();
    expect(screen.getByText('zebra crossing')).toBeOnTheScreen();
  });

  it('sits on the tint of the lesson colour, the English in its deep colour', async () => {
    voices.mockResolvedValue([]);
    await render(
      <LessonHue.Provider value="ocean">
        <WordCard word={myNameIs} />
      </LessonHue.Provider>
    );
    await act(() => Promise.resolve());

    expect(screen.getByTestId('word-card')).toHaveStyle({ backgroundColor: Colors.light.ocean.tint });
    expect(screen.getByText('My name is ...')).toHaveStyle({ color: Colors.light.ocean.text });
  });

  it('shows the picture of a word that has one', async () => {
    voices.mockResolvedValue([]);
    await renderCard({ id: 'everyday-a0-u4-tea', en: 'tea', vi: 'trà', picture: 'teacup_without_handle' });

    // Hidden from screen readers: the word itself is read out.
    expect(screen.getByTestId('picture-teacup_without_handle', { includeHiddenElements: true })).toBeOnTheScreen();
  });
});
