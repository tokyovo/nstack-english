import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter, screen as routerScreen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import LessonScreen from '@/app/lesson/[unitId]';
import { Colors } from '@/constants/theme';
import { getUnit, type Exercise, type Unit } from '@/content';
import { createProgressStore, isLessonCompleted, LOCAL_PROFILE_ID } from '@/progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(() => Promise.resolve([])),
}));

const unit = getUnit('everyday-a0-u1');
if (!unit) throw new Error('everyday-a0-u1 is missing');

/** The track list is another screen; a stand-in is enough to land on. */
function TrackStandIn() {
  return <Text testID="track-stand-in" />;
}

async function openLesson(unitId = 'everyday-a0-u1') {
  await renderRouter(
    { 'lesson/[unitId]': LessonScreen, 'track/[track]': TrackStandIn },
    { initialUrl: `/lesson/${unitId}` }
  );
  await act(() => Promise.resolve());
}

async function press(name: string | RegExp) {
  await fireEvent.press(await screen.findByRole('button', { name }));
}

/** Answers an exercise right, or wrong when `right` is false. */
async function answer(exercise: Exercise, right: boolean) {
  switch (exercise.type) {
    case 'choose_meaning':
    case 'choose_english':
    case 'listen_choose':
    case 'listen_dialogue':
      await press(right ? exercise.answer : (exercise.options.find((o) => o !== exercise.answer) ?? ''));
      return;
    case 'build_sentence': {
      const order = right ? exercise.answer : [...exercise.answer].reverse();
      for (const [i, tile] of order.entries()) {
        // A tile already placed is named "Bỏ “…”", so the bank tile is the one named by its word.
        await fireEvent.press(screen.getAllByRole('button', { name: tile })[0]);
        expect(screen.getAllByRole('button', { name: /^Bỏ / })).toHaveLength(i + 1);
      }
      await press('Kiểm tra');
      return;
    }
    case 'type_answer':
      await fireEvent.changeText(screen.getByLabelText('Câu trả lời bằng tiếng Anh'), right ? exercise.answer : 'xyz');
      await press('Kiểm tra');
      return;
    case 'speak':
      // Jest has no speech recogniser, so the learner repeats aloud and marks themselves.
      await press(right ? 'Tôi nói được rồi' : 'Tôi chưa nói được');
  }
}

/** Home and /premium are other screens too; stand-ins are enough to land on. */
function HomeStandIn() {
  return <Text testID="home-stand-in" />;
}

function PremiumStandIn() {
  return <Text testID="premium-stand-in" />;
}

function StackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

/** Opens a lesson the way a learner does: home, then the track, then the lesson on top of them. */
async function openLessonFromTrack(unitId: string) {
  await renderRouter(
    {
      _layout: StackLayout,
      index: HomeStandIn,
      'track/[track]': TrackStandIn,
      'lesson/[unitId]': LessonScreen,
      premium: PremiumStandIn,
    },
    { initialUrl: '/' }
  );
  await testRouter.push('/track/everyday');
  await testRouter.push(`/lesson/${unitId}`);
  await act(() => Promise.resolve());
}

/** Plays every step of a bundled unit, answering each exercise right, up to the result. */
async function playToResult(played: Unit) {
  await press('Bắt đầu học');
  for (let i = 0; i < played.words.length; i++) await press('Tiếp tục');
  for (const exercise of played.exercises) {
    await answer(exercise, true);
    await press('Tiếp tục');
  }
  expect(await screen.findByRole('heading', { name: 'Xong bài học!' })).toBeOnTheScreen();
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Lesson screen', () => {
  it('opens on the unit title, its goals and the Vietnamese usage note', async () => {
    await openLesson();

    expect(await screen.findByRole('heading', { name: 'Chào hỏi' })).toBeOnTheScreen();
    expect(screen.getByText('Có thể nói tên mình')).toBeOnTheScreen();
    expect(screen.getByText(unit.note_vi ?? '')).toBeOnTheScreen();
    expect(screen.queryByText('Bạn đã học xong bài này.')).toBeNull();
  });

  it('plays every word card, then every exercise, then shows the score and saves the lesson', async () => {
    await openLesson();
    await press('Bắt đầu học');

    for (const word of unit.words) {
      expect(screen.getByTestId('word-card')).toHaveTextContent(word.en, { exact: false });
      await press('Tiếp tục');
    }
    for (const [i, exercise] of unit.exercises.entries()) {
      await answer(exercise, i !== 0);
      await press('Tiếp tục');
    }

    const total = unit.exercises.length;
    expect(await screen.findByRole('heading', { name: 'Xong bài học!' })).toBeOnTheScreen();
    expect(screen.getByText(`Bạn trả lời đúng ${total - 1}/${total} câu.`)).toBeOnTheScreen();
    // A tap ends the count-up at the unit's new words.
    await fireEvent.press(screen.getByTestId('celebration'));
    expect(screen.getByTestId('words-count')).toHaveTextContent(String(unit.words.length));
    expect(screen.getByText('từ mới đã học')).toBeOnTheScreen();

    const progress = await createProgressStore().load(LOCAL_PROFILE_ID);
    expect(progress.lessons['everyday-a0-u1']).toMatchObject({ bestCorrect: total - 1, total, timesCompleted: 1 });
    expect(progress.answers['everyday-a0-u1-e01']).toEqual([expect.objectContaining({ correct: false })]);
    expect(progress.answers['everyday-a0-u1-e02']).toEqual([expect.objectContaining({ correct: true })]);
  });

  it('opens in the colour of its track: an Đời sống lesson on a lotus band with a lotus start button', async () => {
    await openLesson();

    expect(await screen.findByTestId('lesson-band')).toHaveStyle({ backgroundColor: Colors.light.lotus.fill });
    expect(screen.getByRole('button', { name: 'Bắt đầu học' })).toHaveStyle({ backgroundColor: Colors.light.lotus.fill });
  });

  it('shows a Trẻ em lesson in mango', async () => {
    await openLesson('kids-a0-u1');

    expect(await screen.findByTestId('lesson-band')).toHaveStyle({ backgroundColor: Colors.light.mango.fill });
  });

  it('fills the lotus progress bar as steps are passed, at once on a right answer', async () => {
    await openLesson();
    await press('Bắt đầu học');
    const bar = () => screen.getByRole('progressbar');

    expect(bar()).toHaveAccessibilityValue({ min: 0, max: (unit?.words.length ?? 0) + (unit?.exercises.length ?? 0), now: 0 });
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ backgroundColor: Colors.light.lotus.base });
    for (let i = 0; i < unit.words.length; i++) await press('Tiếp tục');
    expect(bar()).toHaveAccessibilityValue({ now: 9 });

    // A wrong answer moves it only on "Tiếp tục"; a right one as soon as it is checked.
    const [first, second] = unit.exercises;
    await answer(first, false);
    expect(bar()).toHaveAccessibilityValue({ now: 9 });
    await press('Tiếp tục');
    expect(bar()).toHaveAccessibilityValue({ now: 10 });
    await answer(second, true);
    expect(bar()).toHaveAccessibilityValue({ now: 11 });
    await press('Tiếp tục');
    expect(bar()).toHaveAccessibilityValue({ now: 11 });
  });

  it('shows a completed lesson as done when it is opened again', async () => {
    await createProgressStore().completeLesson(LOCAL_PROFILE_ID, { unitId: 'everyday-a0-u1', correct: 14, total: 14 });

    await openLesson();

    expect(await screen.findByText('Bạn đã học xong bài này.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Học lại' })).toBeOnTheScreen();
  });

  it('says when the result could not be saved, and saves it on "Thử lại"', async () => {
    await openLesson();
    await press('Bắt đầu học');
    for (let i = 0; i < unit.words.length; i++) await press('Tiếp tục');
    for (const exercise of unit.exercises.slice(0, -1)) {
      await answer(exercise, true);
      await press('Tiếp tục');
    }
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));
    await answer(unit.exercises[unit.exercises.length - 1], true);
    await press('Tiếp tục');

    expect(await screen.findByText('Chưa lưu được kết quả. Hãy thử lại.')).toBeOnTheScreen();
    let progress = await createProgressStore().load(LOCAL_PROFILE_ID);
    expect(isLessonCompleted(progress, 'everyday-a0-u1')).toBe(false);

    await press('Thử lại');

    expect(await screen.findByRole('heading', { name: 'Xong bài học!' })).toBeOnTheScreen();
    progress = await createProgressStore().load(LOCAL_PROFILE_ID);
    expect(isLessonCompleted(progress, 'everyday-a0-u1')).toBe(true);
    expect(progress.answers['everyday-a0-u1-e14']).toHaveLength(1);
  });

  it('offers the track list when the unit is the last one of its track', async () => {
    await openLesson();
    await playToResult(unit);

    expect(await screen.findByRole('link', { name: 'Về danh sách bài' })).toHaveProp('href', '/track/everyday');
  });

  it('offers a way to leave on the intro, every step and the result', async () => {
    await openLesson();
    const leave = () => screen.getByRole('link', { name: 'Rời bài học, quay lại chủ đề Đời sống' });

    expect(leave()).toHaveProp('href', '/track/everyday');
    expect(leave()).toHaveTextContent('Rời bài học');
    await press('Bắt đầu học');
    for (let i = 0; i < unit.words.length; i++) {
      expect(leave()).toBeOnTheScreen();
      await press('Tiếp tục');
    }
    for (const exercise of unit.exercises) {
      expect(leave()).toBeOnTheScreen();
      await answer(exercise, true);
      await press('Tiếp tục');
    }
    expect(await screen.findByRole('heading', { name: 'Xong bài học!' })).toBeOnTheScreen();
    expect(leave()).toBeOnTheScreen();
  });

  it('keeps the answers already given when the learner leaves mid-lesson', async () => {
    await openLesson();
    await press('Bắt đầu học');
    for (let i = 0; i < unit.words.length; i++) await press('Tiếp tục');
    const [first, second] = unit.exercises;
    await answer(first, false);
    await press('Tiếp tục');
    await answer(second, true);

    await fireEvent.press(screen.getByRole('link', { name: 'Rời bài học, quay lại chủ đề Đời sống' }));

    expect(routerScreen).toHavePathname('/track/everyday');
    expect(await screen.findByTestId('track-stand-in')).toBeOnTheScreen();
    const progress = await createProgressStore().load(LOCAL_PROFILE_ID);
    expect(progress.answers['everyday-a0-u1-e01']).toEqual([expect.objectContaining({ correct: false })]);
    expect(progress.answers['everyday-a0-u1-e02']).toEqual([expect.objectContaining({ correct: true })]);
    expect(isLessonCompleted(progress, 'everyday-a0-u1')).toBe(false);
  });

  it('says so when the lesson does not exist', async () => {
    await openLesson('everyday-a0-u99');

    expect(await screen.findByText('Không tìm thấy bài học này.')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeOnTheScreen();
  });

  // Android back from the screen a result leads to must never reopen the finished lesson.
  describe('leaving the result', () => {
    it('"Về danh sách bài" returns to the track it was opened from, so back then goes home, not to a second copy of the track', async () => {
      await openLessonFromTrack('everyday-a0-u1');
      await playToResult(unit);

      await fireEvent.press(screen.getByRole('link', { name: 'Về danh sách bài' }));
      expect(routerScreen).toHavePathname('/track/everyday');

      await testRouter.back('/');
    });

    it('back from the result itself goes to the track under it', async () => {
      await openLessonFromTrack('everyday-a0-u1');
      await playToResult(unit);

      await testRouter.back('/track/everyday');
      expect(await screen.findByTestId('track-stand-in')).toBeOnTheScreen();
    });

    it('"Học bài tiếp theo" takes the lesson\'s place, so back goes to the track, not the finished lesson', async () => {
      await openLessonFromTrack('everyday-a0-u1');
      await playToResult(unit);

      await fireEvent.press(screen.getByTestId('next-unit'));
      expect(routerScreen).toHavePathname('/lesson/everyday-a0-u2');

      await testRouter.back('/track/everyday');
    });

    it('the Premium link of a free learner takes the lesson\'s place, so back goes to the track', async () => {
      const third = getUnit('everyday-a0-u3');
      if (!third) throw new Error('everyday-a0-u3 is missing');
      await openLessonFromTrack('everyday-a0-u3');
      await playToResult(third);

      await fireEvent.press(screen.getByTestId('next-unit'));
      expect(routerScreen).toHavePathname('/premium');
      expect(await screen.findByTestId('premium-stand-in')).toBeOnTheScreen();

      await testRouter.back('/track/everyday');
    });
  });
});

