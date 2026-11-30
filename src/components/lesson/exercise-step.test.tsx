import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

import { audioFiles } from '@/audio/files';
import { audioKey } from '@/audio/key';
import { ExerciseStep } from '@/components/lesson/exercise-step';
import { ScrollToEndContext } from '@/components/scroll-to-end';
import { Colors } from '@/constants/theme';
import { getUnit, type Exercise } from '@/content';
import { seeded } from '@/lesson/__fixtures__/seeded';
import { fakeDevice } from '@/speech/__fixtures__/fake-recognition';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(),
  VoiceQuality: jest.requireActual('expo-speech/build/Speech.types').VoiceQuality,
}));

jest.mock('expo-speech-recognition', () => jest.requireActual('@/speech/__fixtures__/fake-recognition'));

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const { players } = jest.requireMock<typeof import('../../../__mocks__/expo-audio')>('expo-audio');
const voices = jest.mocked(Speech.getAvailableVoicesAsync);
const englishVoice = { identifier: 'en-us-1', name: 'Samantha', quality: Speech.VoiceQuality.Default, language: 'en-US' };

function exercise(id: string): Exercise {
  const found = getUnit('everyday-a0-u1')?.exercises.find((e) => e.id === `everyday-a0-u1-${id}`);
  if (!found) throw new Error(`no exercise ${id} in everyday A0 u1`);
  return found;
}

const words = getUnit('everyday-a0-u1')?.words ?? [];

/** An English text the course does not have, so it has no generated recording. */
const notInTheCourse = 'The zebra crossing is over there.';

/** The exercise with `notInTheCourse` as the English the learner hears. */
function withoutRecording(item: Exercise): Exercise {
  if (item.type === 'listen_choose') return { ...item, audio: notInTheCourse };
  if (item.type === 'speak') return { ...item, text: notInTheCourse };
  throw new Error(`${item.type} has nothing to hear`);
}

const onAnswer = jest.fn();
const onContinue = jest.fn();

async function renderStep(item: Exercise, random?: () => number) {
  await render(<ExerciseStep exercise={item} words={words} onAnswer={onAnswer} onContinue={onContinue} random={random} />);
  await act(() => Promise.resolve());
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

beforeEach(() => {
  jest.clearAllMocks();
  fakeDevice.reset();
  players.length = 0;
  voices.mockResolvedValue([englishVoice]);
});

describe('choose_meaning', () => {
  it('shows the English word and accepts its Vietnamese meaning', async () => {
    await renderStep(exercise('e01'));

    expect(screen.getByText('Hello')).toBeOnTheScreen();
    await press('Xin chào');

    expect(screen.getByText('Đúng rồi!')).toBeOnTheScreen();
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('shows the right meaning in Vietnamese feedback after a wrong choice, then continues', async () => {
    await renderStep(exercise('e01'));

    await press('Tạm biệt');

    expect(screen.getByText('Chưa đúng.')).toBeOnTheScreen();
    expect(screen.getByText('Đáp án đúng: Xin chào')).toBeOnTheScreen();
    expect(onAnswer).toHaveBeenCalledWith(false);
    await press('Tiếp tục');
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('takes only the first choice', async () => {
    await renderStep(exercise('e01'));

    await press('Tạm biệt');
    await press('Xin chào');

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(false);
  });
});

describe('answer sheet', () => {
  const light = Colors.light;

  it('asks the screen to scroll down to it once it is laid out, so Continue is never below the fold', async () => {
    const scrollToEnd = jest.fn();
    await render(
      <ScrollToEndContext.Provider value={scrollToEnd}>
        <ExerciseStep exercise={exercise('e01')} words={words} onAnswer={onAnswer} onContinue={onContinue} />
      </ScrollToEndContext.Provider>
    );
    await act(() => Promise.resolve());
    expect(scrollToEnd).not.toHaveBeenCalled();

    await press('Xin chào');
    await fireEvent(screen.getByTestId('feedback'), 'layout', { nativeEvent: { layout: { x: 0, y: 900, width: 390, height: 200 } } });

    expect(scrollToEnd).toHaveBeenCalledTimes(1);
  });

  it('is not shown before an answer, so it never covers the options', async () => {
    await renderStep(exercise('e01'));

    expect(screen.queryByTestId('feedback')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tiếp tục' })).toBeNull();
  });

  it('slides up in the success tint with a tick and a success Continue after a right answer', async () => {
    await renderStep(exercise('e01'));

    await press('Xin chào');

    expect(screen.getByTestId('feedback')).toHaveStyle({ backgroundColor: light.success.tint });
    expect(screen.getByTestId('feedback-icon-correct', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toHaveStyle({ backgroundColor: light.success.fill });
  });

  it('slides up in the danger tint with a cross and a danger Continue after a wrong answer', async () => {
    await renderStep(exercise('e01'));

    await press('Tạm biệt');

    expect(screen.getByTestId('feedback')).toHaveStyle({ backgroundColor: light.danger.tint });
    expect(screen.getByTestId('feedback-icon-wrong', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toHaveStyle({ backgroundColor: light.danger.fill });
  });

  it('plays the right-answer sound once with the sheet after a right answer', async () => {
    await renderStep(exercise('e01'));
    expect(createAudioPlayer).not.toHaveBeenCalled();

    await press('Xin chào');

    expect(jest.mocked(createAudioPlayer).mock.calls).toEqual([[{ testUri: 'assets/sounds/correct.mp3' }]]);
    expect(players[0].play).toHaveBeenCalledTimes(1);
  });

  it('plays the wrong-answer sound with the sheet after a wrong answer', async () => {
    await renderStep(exercise('e01'));

    await press('Tạm biệt');

    expect(jest.mocked(createAudioPlayer).mock.calls).toEqual([[{ testUri: 'assets/sounds/wrong.mp3' }]]);
    expect(players[0].play).toHaveBeenCalledTimes(1);
  });

  it('plays the recording of the right English answer from the sheet after a wrong one', async () => {
    await renderStep(exercise('e04'));

    await press('Goodbye');
    await fireEvent.press(within(screen.getByTestId('feedback')).getByRole('button', { name: 'Nghe' }));

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('Good morning')].normal);
  });

  describe('rise', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
      jest.useRealTimers();
      // The preset's isReduceMotionEnabled is a jest.fn, which restoreAllMocks leaves as a test set it.
      jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockImplementation(() => Promise.resolve(false));
    });

    function sheetOffset(): number {
      const transform = StyleSheet.flatten(screen.getByTestId('feedback').props.style)?.transform ?? [];
      const entry = transform.find((t: object) => 'translateY' in t) as { translateY: number } | undefined;
      return entry?.translateY ?? 0;
    }

    it('rises 24 px into place over 200 ms when motion is allowed', async () => {
      await renderStep(exercise('e01'));

      await press('Xin chào');
      expect(sheetOffset()).toBe(24);
      await act(() => jest.advanceTimersByTime(250));

      expect(sheetOffset()).toBe(0);
    });

    it('sits in place, without moving, while the motion setting is not yet known', async () => {
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise(() => {}));
      await renderStep(exercise('e01'));

      await press('Xin chào');
      expect(sheetOffset()).toBe(0);
      await act(() => jest.advanceTimersByTime(100));

      expect(sheetOffset()).toBe(0);
    });

    it('never moves when the system asks for reduced motion', async () => {
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
      await renderStep(exercise('e01'));

      await press('Xin chào');
      expect(sheetOffset()).toBe(0);
      await act(() => jest.advanceTimersByTime(100));

      expect(sheetOffset()).toBe(0);
    });
  });

  it('offers no play button when the right answer is Vietnamese', async () => {
    await renderStep(exercise('e01'));

    await press('Tạm biệt');

    expect(within(screen.getByTestId('feedback')).queryByRole('button', { name: 'Nghe' })).toBeNull();
  });
});

describe('choose_english', () => {
  it('shows the Vietnamese prompt and accepts the English answer', async () => {
    await renderStep(exercise('e04'));

    expect(screen.getByText('Chào buổi sáng')).toBeOnTheScreen();
    await press('Good morning');

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('shows the right English after a wrong choice', async () => {
    await renderStep(exercise('e04'));

    await press('Goodbye');

    expect(screen.getByText('Đáp án đúng: Good morning')).toBeOnTheScreen();
  });
});

describe('listen_choose', () => {
  it('plays the recording on "Nghe" without showing the text, and accepts what was heard', async () => {
    voices.mockResolvedValue([]);
    await renderStep(exercise('e07'));

    expect(screen.getByText('Nghe và chọn câu bạn nghe được')).toBeOnTheScreen();
    await press('Nghe');
    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('How are you?')].normal);
    expect(Speech.speak).not.toHaveBeenCalled();
    // The words are shown only as options, not as the prompt.
    expect(screen.getAllByText('How are you?')).toHaveLength(1);

    await press('How are you?');
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('plays the slow clip of the sentence on "Nghe chậm", never a rate change', async () => {
    voices.mockResolvedValue([]);
    await renderStep(exercise('e07'));

    await press('Nghe chậm');

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey('How are you?')].slow);
    expect(players[0].setPlaybackRate).not.toHaveBeenCalled();
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('has no "Nghe chậm" for a single word, which has no slow clip', async () => {
    await renderStep(exercise('e03'));

    expect(screen.getByRole('button', { name: 'Nghe' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Nghe chậm' })).toBeNull();
  });

  it('has no "Nghe chậm" for a text with no recording', async () => {
    await renderStep(withoutRecording(exercise('e07')));

    expect(screen.getByRole('button', { name: 'Nghe' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Nghe chậm' })).toBeNull();
  });

  it('speaks a text with no recording with the device voice', async () => {
    await renderStep(withoutRecording(exercise('e07')));

    await press('Nghe');

    expect(Speech.speak).toHaveBeenCalledWith(notInTheCourse, expect.objectContaining({ language: 'en-US' }));
  });

  it('shows the text instead of "Nghe" when it has no recording and the device no English voice', async () => {
    voices.mockResolvedValue([]);
    await renderStep(withoutRecording(exercise('e07')));

    expect(screen.queryByRole('button', { name: 'Nghe' })).toBeNull();
    expect(screen.getByText('Chọn câu giống với câu này')).toBeOnTheScreen();
    expect(screen.getByTestId('listen-text')).toHaveTextContent(notInTheCourse);
  });
});

describe('listen_dialogue', () => {
  const dialogue: Exercise = {
    id: 'everyday-a0-u1-e99',
    type: 'listen_dialogue',
    lines: [
      { speaker: 'A', en: 'Hello, Lan! How are you?', vi: 'Chào Lan! Lan khỏe không?' },
      { speaker: 'B', en: "I'm fine, thank you.", vi: 'Mình khỏe, cảm ơn.' },
    ],
    question: 'Lan trả lời thế nào?',
    options: ['Lan khỏe', 'Lan mệt', 'Lan đói'],
    answer: 'Lan khỏe',
  };

  it('plays the dialogue on "Nghe", shows the question in Vietnamese, and hides what is said until the answer', async () => {
    voices.mockResolvedValue([englishVoice]);
    await renderStep(dialogue);

    expect(screen.getByText('Nghe đoạn hội thoại rồi trả lời')).toBeOnTheScreen();
    expect(screen.getByText('Lan trả lời thế nào?')).toBeOnTheScreen();
    expect(screen.queryByText("I'm fine, thank you.")).toBeNull();
    await press('Nghe');
    // No recording in this test: the device voice says the whole dialogue, line by line.
    expect(Speech.speak).toHaveBeenCalledWith("Hello, Lan! How are you?\nI'm fine, thank you.", expect.objectContaining({ language: 'en-US' }));

    await press('Lan khỏe');
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('shows every line with its speaker and meaning after the answer, right or wrong', async () => {
    voices.mockResolvedValue([englishVoice]);
    await renderStep(dialogue);

    await press('Lan mệt');

    expect(onAnswer).toHaveBeenCalledWith(false);
    expect(screen.getByText('Đáp án đúng: Lan khỏe')).toBeOnTheScreen();
    const transcript = screen.getByTestId('dialogue-transcript');
    expect(within(transcript).getByText('Hello, Lan! How are you?')).toBeOnTheScreen();
    expect(within(transcript).getByText('Chào Lan! Lan khỏe không?')).toBeOnTheScreen();
    expect(within(transcript).getByText("I'm fine, thank you.")).toBeOnTheScreen();
    expect(within(transcript).getByText('Mình khỏe, cảm ơn.')).toBeOnTheScreen();
    expect(transcript.props).toMatchObject({ role: 'group', 'aria-label': 'Lời đoạn hội thoại' });
    expect(within(transcript).getAllByRole('img').map((badge) => badge.props['aria-label'])).toEqual(['Người nói A', 'Người nói B']);
    // The right answer is Vietnamese, so the sheet offers no recording of it.
    expect(screen.queryByTestId('listen-answer')).toBeNull();
  });

  it('shows the dialogue to read instead of "Nghe" when it has no recording and the device no English voice', async () => {
    voices.mockResolvedValue([]);
    await renderStep(dialogue);

    expect(screen.queryByRole('button', { name: 'Nghe' })).toBeNull();
    expect(screen.getByText('Đọc đoạn hội thoại rồi trả lời')).toBeOnTheScreen();
    expect(within(screen.getByTestId('dialogue-transcript')).getByText("I'm fine, thank you.")).toBeOnTheScreen();
  });
});

describe('build_sentence', () => {
  it('builds the sentence from tiles and accepts the right order', async () => {
    await renderStep(exercise('e06'));

    expect(screen.getByText('Tên tôi là Lan.')).toBeOnTheScreen();
    for (const tile of ['My', 'name', 'is', 'Lan']) await press(tile);
    await press('Kiểm tra');

    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.getByText('Đúng rồi!')).toBeOnTheScreen();
  });

  it('lets a placed tile be taken back before checking', async () => {
    await renderStep(exercise('e06'));

    await press('My');
    await press('you');
    await press('Bỏ “you”');
    for (const tile of ['name', 'is', 'Lan']) await press(tile);
    await press('Kiểm tra');

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('shows the right sentence after a wrong order', async () => {
    await renderStep(exercise('e06'));

    for (const tile of ['name', 'My', 'is', 'Lan']) await press(tile);
    await press('Kiểm tra');

    expect(onAnswer).toHaveBeenCalledWith(false);
    expect(screen.getByText('Đáp án đúng: My name is Lan')).toBeOnTheScreen();
  });

  it('cannot be checked before a tile is placed', async () => {
    await renderStep(exercise('e06'));

    await press('Kiểm tra');

    expect(onAnswer).not.toHaveBeenCalled();
  });
});

describe('type_answer', () => {
  it('accepts a listed variant typed in lower case, sent with the keyboard', async () => {
    await renderStep(exercise('e09'));

    expect(screen.getByText('Tạm biệt')).toBeOnTheScreen();
    const input = screen.getByLabelText('Câu trả lời bằng tiếng Anh');
    await fireEvent.changeText(input, ' bye. ');
    await fireEvent(input, 'submitEditing');

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('shows the right answer after a wrong one and keeps what was typed', async () => {
    await renderStep(exercise('e09'));

    await fireEvent.changeText(screen.getByLabelText('Câu trả lời bằng tiếng Anh'), 'Good night');
    await press('Kiểm tra');

    expect(onAnswer).toHaveBeenCalledWith(false);
    expect(screen.getByText('Đáp án đúng: Goodbye')).toBeOnTheScreen();
    expect(screen.getByLabelText('Câu trả lời bằng tiếng Anh')).toHaveDisplayValue('Good night');
  });

  it('cannot be checked while empty', async () => {
    await renderStep(exercise('e09'));

    await fireEvent.changeText(screen.getByLabelText('Câu trả lời bằng tiếng Anh'), '   ');
    await press('Kiểm tra');

    expect(onAnswer).not.toHaveBeenCalled();
  });
});

describe('speak', () => {
  const askSystem = ExpoSpeechRecognitionModule.requestPermissionsAsync;

  /** The learner taps "Nói", the recogniser starts, and the step is waiting for speech. */
  async function startSpeaking() {
    await press('Nói');
    expect(await screen.findByText('Đang nghe... Bạn hãy nói câu ở trên.')).toBeOnTheScreen();
    expect(ExpoSpeechRecognitionModule.start).toHaveBeenCalledTimes(1);
  }

  async function heard(...transcripts: string[]) {
    await act(() => fakeDevice.hear(...transcripts));
  }

  it('shows the English and its meaning, and asks for the microphone only after "Nói" and the reason', async () => {
    await renderStep(exercise('e15'));

    expect(screen.getByText('Nói câu này bằng tiếng Anh')).toBeOnTheScreen();
    expect(screen.getByText("I'm fine, thank you.")).toBeOnTheScreen();
    expect(screen.getByText('Tôi khỏe, cảm ơn bạn.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Nghe' })).toBeOnTheScreen();
    expect(ExpoSpeechRecognitionModule.getPermissionsAsync).not.toHaveBeenCalled();

    await press('Nói');
    expect(await screen.findByText(/ứng dụng cần dùng micrô/)).toBeOnTheScreen();
    expect(askSystem).not.toHaveBeenCalled();

    await press('Cho phép dùng micrô');
    expect(askSystem).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Đang nghe... Bạn hãy nói câu ở trên.')).toBeOnTheScreen();
    await heard('I am fine thank you');

    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.getByText('Máy nghe được:')).toBeOnTheScreen();
    expect(screen.getByText('I am fine thank you')).toBeOnTheScreen();
    expect(screen.getByText('Đúng rồi!')).toBeOnTheScreen();
  });

  it('plays the slow clip of the sentence to repeat on "Nghe chậm"', async () => {
    await renderStep(exercise('e15'));

    await press('Nghe chậm');

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey("I'm fine, thank you.")].slow);
  });

  it('listens straight away when the microphone is already allowed', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));

    await startSpeaking();

    expect(screen.queryByText(/ứng dụng cần dùng micrô/)).toBeNull();
    expect(askSystem).not.toHaveBeenCalled();
  });

  it('starts listening once and answers once when "Nói" is tapped twice quickly', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    const speakButton = screen.getByRole('button', { name: 'Nói' });

    await act(async () => {
      fireEvent.press(speakButton);
      fireEvent.press(speakButton);
    });
    await heard('I am fine thank you');

    expect(ExpoSpeechRecognitionModule.start).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('marks a phrase heard too differently as wrong and shows the right one', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();

    await heard('good morning');

    expect(onAnswer).toHaveBeenCalledWith(false);
    expect(screen.getByText('good morning')).toBeOnTheScreen();
    expect(screen.getByText('Chưa đúng.')).toBeOnTheScreen();
    expect(screen.getByText("Đáp án đúng: I'm fine, thank you.")).toBeOnTheScreen();
  });

  it('says "Đúng rồi!" when the recogniser heard the phrase', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();

    await heard('I am fine thank you');

    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.getByText('Đúng rồi!')).toBeOnTheScreen();
  });

  it('stops listening on "Nói xong" and judges what was heard', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();
    await act(() => fakeDevice.emit('result', { isFinal: true, results: [{ transcript: "I'm fine, thank you", confidence: 1 }] }));

    await press('Nói xong');

    expect(ExpoSpeechRecognitionModule.stop).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('lets the learner try again when nothing was heard, without counting an answer', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();

    await act(() => fakeDevice.fail('no-speech'));

    expect(onAnswer).not.toHaveBeenCalled();
    expect(screen.getByText(/Chưa nghe thấy bạn nói/)).toBeOnTheScreen();
    jest.mocked(ExpoSpeechRecognitionModule.start).mockClear();
    await startSpeaking();
  });

  it('offers self-check after nothing was heard, so a silent microphone is not a dead end', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();
    await act(() => fakeDevice.fail('no-speech'));

    await press('Không dùng micrô, tự chấm');
    await press('Tôi nói được rồi');

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('falls back to listen, repeat and self-check when the microphone is refused', async () => {
    fakeDevice.answer = 'denied';
    await renderStep(exercise('e15'));

    await press('Nói');
    await press('Cho phép dùng micrô');

    expect(await screen.findByText(/chưa được dùng micrô/)).toBeOnTheScreen();
    expect(screen.getByText('Bấm “Nghe” để nghe câu mẫu, nói to theo, rồi tự chấm.')).toBeOnTheScreen();
    expect(ExpoSpeechRecognitionModule.start).not.toHaveBeenCalled();
    await press('Tôi nói được rồi');

    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Tôi nói được rồi' })).toBeNull();
    // The learner judged it, so the sheet says so instead of praising.
    expect(screen.getByText('Bạn tự chấm: nói được')).toBeOnTheScreen();
    expect(screen.queryByText('Đúng rồi!')).toBeNull();
    expect(screen.getByTestId('feedback')).toHaveStyle({ backgroundColor: Colors.light.success.tint });
    expect(screen.getByTestId('feedback-icon-correct', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(jest.mocked(createAudioPlayer).mock.calls).toContainEqual([{ testUri: 'assets/sounds/correct.mp3' }]);
  });

  it('goes to self-check, without asking, when the microphone was refused before', async () => {
    fakeDevice.permission = 'denied';
    await renderStep(exercise('e15'));

    await press('Nói');

    expect(await screen.findByText(/chưa được dùng micrô/)).toBeOnTheScreen();
    expect(askSystem).not.toHaveBeenCalled();
  });

  it('goes to self-check when the learner would rather not use the microphone', async () => {
    await renderStep(exercise('e15'));

    await press('Nói');
    await press('Không dùng micrô, tự chấm');

    expect(askSystem).not.toHaveBeenCalled();
    await press('Tôi chưa nói được');
    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('goes to self-check when the recogniser fails', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await startSpeaking();

    await act(() => fakeDevice.fail('network'));

    expect(screen.getByText(/Máy chưa nghe được giọng nói lúc này/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tôi nói được rồi' })).toBeOnTheScreen();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('offers only listen, repeat and self-check on a device without recognition', async () => {
    fakeDevice.available = false;
    await renderStep(exercise('e15'));

    expect(screen.queryByRole('button', { name: 'Nói' })).toBeNull();
    expect(screen.getByText('Bấm “Nghe” để nghe câu mẫu, nói to theo, rồi tự chấm.')).toBeOnTheScreen();
    await press('Tôi chưa nói được');

    expect(onAnswer).toHaveBeenCalledWith(false);
    expect(screen.getByText('Bạn tự chấm: chưa được')).toBeOnTheScreen();
    expect(screen.queryByText('Chưa đúng.')).toBeNull();
    expect(screen.getByTestId('feedback')).toHaveStyle({ backgroundColor: Colors.light.danger.tint });
    expect(jest.mocked(createAudioPlayer).mock.calls).toContainEqual([{ testUri: 'assets/sounds/wrong.mp3' }]);
    expect(screen.getByText("Đáp án đúng: I'm fine, thank you.")).toBeOnTheScreen();
    expect(screen.queryByText('Bấm “Nghe” để nghe câu mẫu, nói to theo, rồi tự chấm.')).toBeNull();
  });

  it('offers "Nghe" from the recording where the device has no English voice', async () => {
    fakeDevice.available = false;
    voices.mockResolvedValue([]);
    await renderStep(exercise('e15'));

    await press('Nghe');

    expect(createAudioPlayer).toHaveBeenCalledWith(audioFiles[audioKey("I'm fine, thank you.")].normal);
    expect(screen.getByText('Bấm “Nghe” để nghe câu mẫu, nói to theo, rồi tự chấm.')).toBeOnTheScreen();
  });

  it('stops the recording before the recogniser starts', async () => {
    fakeDevice.permission = 'granted';
    await renderStep(exercise('e15'));
    await press('Nghe');

    await startSpeaking();

    expect(players[0].remove).toHaveBeenCalled();
  });

  it('asks to read aloud when a text has no recording and the device can neither recognise nor speak English', async () => {
    fakeDevice.available = false;
    voices.mockResolvedValue([]);
    await renderStep(withoutRecording(exercise('e15')));

    expect(screen.queryByRole('button', { name: 'Nghe' })).toBeNull();
    expect(screen.getByText('Bạn hãy đọc to câu ở trên, rồi tự chấm.')).toBeOnTheScreen();
  });
});

describe('choices', () => {
  const light = Colors.light;
  /** An exercise of a free everyday A0 unit, shown with that unit's words. */
  async function renderFrom(unitNumber: number, id: string) {
    const unit = getUnit(`everyday-a0-u${unitNumber}`);
    const item = unit?.exercises.find((e) => e.id === `everyday-a0-u${unitNumber}-${id}`);
    if (!unit || !item) throw new Error(`no exercise ${id} in everyday A0 u${unitNumber}`);
    await render(<ExerciseStep exercise={item} words={unit.words} onAnswer={onAnswer} onContinue={onContinue} />);
    await act(() => Promise.resolve());
  }

  /** The option button whose text is `text`. */
  function option(text: string) {
    return screen.getByRole('button', { name: text });
  }

  it('shows the picture of each English option whose word has one', async () => {
    await renderFrom(2, 'e02');

    for (const slug of ['keycap_2', 'keycap_3', 'keycap_10']) {
      expect(screen.getByTestId(`picture-${slug}`, { includeHiddenElements: true })).toBeOnTheScreen();
    }
  });

  it('shows the picture beside a Vietnamese meaning whose word has one', async () => {
    await renderFrom(2, 'e01');

    expect(within(option('hai')).getByTestId('picture-keycap_2', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('pictures a Vietnamese option that is one of its word’s meanings ("bố" of "bố, ba")', async () => {
    await renderFrom(3, 'e01');

    expect(within(option('bố')).getByTestId('picture-man', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('keeps every option the same height and its text in line when only some have pictures', async () => {
    await renderFrom(3, 'e01');

    for (const text of ['mẹ', 'bố', 'vợ']) expect(option(text)).toHaveStyle({ minHeight: 64 });
  });

  it('shows no picture for options that are not words of the unit', async () => {
    await renderFrom(3, 'e12');

    expect(screen.queryAllByTestId(/^picture-/, { includeHiddenElements: true })).toHaveLength(0);
  });

  it('marks the right option in success and a wrong choice in danger once answered', async () => {
    await renderFrom(2, 'e02');

    await fireEvent.press(option('two'));

    expect(option('three')).toHaveStyle({ backgroundColor: light.success.tint, borderBottomColor: light.success.base });
    expect(option('two')).toHaveStyle({ backgroundColor: light.danger.tint, borderBottomColor: light.danger.base });
    expect(option('ten')).toHaveStyle({ backgroundColor: light.surface });
  });

  describe('bounce', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    function scaleOf(text: string): number {
      const transform = StyleSheet.flatten(screen.getByTestId(`bounce-${text}`).props.style)?.transform ?? [];
      const entry = transform.find((t: object) => 'scale' in t) as { scale: number } | undefined;
      return entry?.scale ?? 1;
    }

    it('bounces a right choice once: up to 1.06, back to 1 in 180 ms', async () => {
      await renderFrom(2, 'e02');

      await fireEvent.press(option('three'));
      await act(() => jest.advanceTimersByTime(90));
      expect(scaleOf('three')).toBeCloseTo(1.06, 2);
      await act(() => jest.advanceTimersByTime(120));
      expect(scaleOf('three')).toBe(1);
    });

    it('does not bounce a wrong choice', async () => {
      await renderFrom(2, 'e02');

      await fireEvent.press(option('two'));
      await act(() => jest.advanceTimersByTime(90));

      expect(scaleOf('two')).toBe(1);
      expect(scaleOf('three')).toBe(1);
    });

    it('does not bounce when the system asks for reduced motion', async () => {
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
      await renderFrom(2, 'e02');

      await fireEvent.press(option('three'));
      await act(() => jest.advanceTimersByTime(90));

      expect(scaleOf('three')).toBe(1);
    });
  });
});

describe('option order', () => {
  const item = exercise('e01');
  const options = item.type === 'choose_meaning' ? item.options : [];

  /** The option texts top to bottom, as the learner sees them. */
  function shownOrder() {
    return options.map((_, i) => within(screen.getByTestId(`option-${i}`)).getByText(/./).props.children as string);
  }

  it('shows the options in another order each time the item is shown, so the place gives nothing away', async () => {
    const random = seeded(1);
    const orders: string[][] = [];
    for (let showing = 0; showing < 6; showing++) {
      await renderStep(item, random);
      orders.push(shownOrder());
      await screen.unmount();
    }

    for (const order of orders) expect([...order].sort()).toEqual(['Cảm ơn', 'Tạm biệt', 'Xin chào']);
    expect(new Set(orders.map((order) => order.indexOf('Xin chào'))).size).toBeGreaterThan(1);
  });

  it('judges the tapped option by its words, wherever it is shown', async () => {
    const random = seeded(1);
    for (let showing = 0; showing < 6; showing++) {
      await renderStep(item, random);
      await fireEvent.press(screen.getByTestId(`option-${shownOrder().indexOf('Xin chào')}`));
      expect(onAnswer).toHaveBeenLastCalledWith(true);
      await screen.unmount();
    }
  });

  it('keeps the order while the item stays on screen', async () => {
    await renderStep(item, seeded(3));
    const before = shownOrder();

    await press('Tạm biệt');
    await screen.rerender(<ExerciseStep exercise={item} words={words} onAnswer={onAnswer} onContinue={onContinue} random={seeded(4)} />);

    expect(shownOrder()).toEqual(before);
  });
});
