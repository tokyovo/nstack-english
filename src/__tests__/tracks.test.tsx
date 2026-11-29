import AsyncStorage from '@react-native-async-storage/async-storage';
import { userEvent, within } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import HomeScreen from '@/app/index';
import TrackScreen from '@/app/track/[track]';
import { Colors } from '@/constants/theme';
import { createProgressStore, LOCAL_PROFILE_ID } from '@/progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/** The lesson player is another ticket; a stand-in screen is enough to land on. */
function LessonStandIn() {
  return <Text testID="lesson-stand-in" />;
}

/** A stack, as in the app, so a screen stays mounted under the one opened from it. */
function StackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function renderApp(initialUrl: string) {
  return renderRouter(
    {
      _layout: StackLayout,
      index: HomeScreen,
      'track/[track]': TrackScreen,
      'lesson/[unitId]': LessonStandIn,
    },
    { initialUrl }
  );
}

function completeEverydayUnit1() {
  return createProgressStore().completeLesson(LOCAL_PROFILE_ID, {
    unitId: 'everyday-a0-u1',
    correct: 10,
    total: 12,
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Track picker (/)', () => {
  it('shows the app name, the tagline and the three tracks', async () => {
    await renderApp('/');

    expect(screen.getByRole('heading', { name: 'Học Tiếng Anh' })).toBeOnTheScreen();
    expect(screen.getByText('Học tiếng Anh từ con số không, mỗi ngày một chút.')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Đời sống/ })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Công việc/ })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Trẻ em/ })).toBeOnTheScreen();
  });

  it('shows how many lessons of a track are completed', async () => {
    await completeEverydayUnit1();
    await renderApp('/');

    const everyday = screen.getByRole('link', { name: /^Đời sống/ });
    expect(await within(everyday).findByText(/^Đã học xong 1\/\d+ bài$/)).toBeOnTheScreen();
  });

  it('draws each track card in its own colour (lotus, ocean, mango) with its picture', async () => {
    await renderApp('/');

    const cards = [
      { name: /^Đời sống/, colour: Colors.light.lotus.fill, picture: 'picture-steaming_bowl' },
      { name: /^Công việc/, colour: Colors.light.ocean.fill, picture: 'picture-briefcase' },
      { name: /^Trẻ em/, colour: Colors.light.mango.fill, picture: 'picture-balloon' },
    ];
    for (const { name, colour, picture } of cards) {
      const card = screen.getByRole('link', { name });
      expect(card).toHaveStyle({ backgroundColor: colour });
      expect(within(card).getByTestId(picture, { includeHiddenElements: true })).toBeOnTheScreen();
    }
  });

  it('opens the track screen when a track is chosen', async () => {
    await renderApp('/');

    await userEvent.press(screen.getByRole('link', { name: /^Đời sống/ }));

    expect(screen).toHavePathname('/track/everyday');
    expect(screen.getByRole('heading', { name: 'Đời sống' })).toBeOnTheScreen();
  });
});

describe('Học tiếp card (/)', () => {
  const completeEveryday = (unitId: string) =>
    createProgressStore().completeLesson(LOCAL_PROFILE_ID, { unitId, correct: 10, total: 12 });

  it('is not shown before any lesson is completed: choosing a track comes first', async () => {
    await renderApp('/');

    const everyday = screen.getByRole('link', { name: /^Đời sống/ });
    expect(await within(everyday).findByText(/^Đã học xong 0\/\d+ bài$/)).toBeOnTheScreen();
    expect(screen.queryByRole('heading', { name: 'Học tiếp' })).toBeNull();
    expect(screen.queryByTestId('continue-lesson')).toBeNull();
  });

  it('names the next lesson above the track cards, in its track colour with its own picture', async () => {
    await completeEverydayUnit1();
    await renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Học tiếp' })).toBeOnTheScreen();
    const card = screen.getByRole('link', { name: 'Học tiếp: Bài 2: Số 1-10. Đời sống' });
    expect(within(card).getByText('Số 1-10')).toBeOnTheScreen();
    expect(card).toHaveStyle({ backgroundColor: Colors.light.lotus.fill });
    expect(within(card).getByTestId('picture-input_numbers', { includeHiddenElements: true })).toBeOnTheScreen();
    const links = screen.getAllByRole('link').map((link) => String(link.props.testID));
    expect(links.indexOf('continue-lesson')).toBeLessThan(links.indexOf('track-everyday'));
    expect(links[0]).toBe('continue-lesson');
  });

  it('opens the next lesson', async () => {
    await completeEverydayUnit1();
    await renderApp('/');

    await userEvent.press(await screen.findByRole('link', { name: /^Học tiếp: Bài 2/ }));

    expect(screen).toHavePathname('/lesson/everyday-a0-u2');
  });

  it('is not shown to a free learner who finished every free lesson of the track', async () => {
    for (const n of [1, 2, 3]) await completeEveryday(`everyday-a0-u${n}`);
    await renderApp('/');

    const everyday = screen.getByRole('link', { name: /^Đời sống/ });
    expect(await within(everyday).findByText(/^Đã học xong 3\/\d+ bài$/)).toBeOnTheScreen();
    expect(screen.queryByTestId('continue-lesson')).toBeNull();
  });
});

describe('This week panel (/)', () => {
  const answer = () => createProgressStore().recordAnswer(LOCAL_PROFILE_ID, { itemId: 'everyday-a0-u1-e1', correct: true });

  it('is not shown before any answer', async () => {
    await renderApp('/');

    expect(await within(screen.getByRole('link', { name: /^Đời sống/ })).findByText(/^Đã học xong 0/)).toBeOnTheScreen();
    expect(screen.queryByTestId('week-panel')).toBeNull();
  });

  it('after an answer today, shows one day this week, today filled, and a streak of one day', async () => {
    await answer();
    await renderApp('/');

    const panel = await screen.findByTestId('week-panel');
    expect(within(panel).getByRole('heading', { name: 'Tuần này: 1 ngày' })).toBeOnTheScreen();
    expect(within(panel).getByText('Chuỗi 1 ngày')).toBeOnTheScreen();
    const days = within(panel).getAllByRole('img');
    expect(days).toHaveLength(7);
    expect(days.filter((day) => /: đã học$/.test(String(day.props.accessibilityLabel)))).toHaveLength(1);
    expect(within(panel).getByRole('img', { name: /^Hôm nay, (Thứ (Hai|Ba|Tư|Năm|Sáu|Bảy)|Chủ nhật): đã học$/ })).toBeOnTheScreen();
  });

  it('sits between the Học tiếp card and the track cards', async () => {
    await answer();
    await completeEverydayUnit1();
    await renderApp('/');

    await screen.findByTestId('week-panel');
    const order = screen
      .getAllByTestId(/^(continue-lesson|week-panel|track-everyday)$/)
      .map((element) => String(element.props.testID));
    expect(order).toEqual(['continue-lesson', 'week-panel', 'track-everyday']);
  });

  it('hides the streak line when the last practised day is three days ago', async () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    await createProgressStore({ now: () => threeDaysAgo }).recordAnswer(LOCAL_PROFILE_ID, {
      itemId: 'everyday-a0-u1-e1',
      correct: true,
    });
    await renderApp('/');

    const panel = await screen.findByTestId('week-panel');
    expect(within(panel).getByRole('heading', { name: /^Tuần này: [01] ngày$/ })).toBeOnTheScreen();
    expect(within(panel).queryByText(/^Chuỗi/)).toBeNull();
  });
});

describe('Track screen (/track/<track>)', () => {
  it('lists the units of each level, not yet started', async () => {
    await renderApp('/track/everyday');

    expect(screen.getByRole('heading', { name: 'Đời sống' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Bắt đầu' })).toBeOnTheScreen();
    expect(await screen.findByRole('link', { name: 'Bài 1: Chào hỏi. Chưa học' })).toBeOnTheScreen();
  });

  it('heads the track with a band in its colour, its picture and how far the learner is', async () => {
    await completeEverydayUnit1();
    await renderApp('/track/everyday');

    const band = screen.getByTestId('track-band');
    expect(band).toHaveStyle({ backgroundColor: Colors.light.lotus.fill });
    expect(within(band).getByRole('heading', { name: 'Đời sống' })).toBeOnTheScreen();
    expect(within(band).getByTestId('picture-steaming_bowl', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(await within(band).findByText(/^Đã học xong 1\/\d+ bài$/)).toBeOnTheScreen();
  });

  it('shows each unit with its own picture, also a unit of greetings with no pictured word', async () => {
    await renderApp('/track/everyday');

    const greetings = await screen.findByRole('link', { name: /^Bài 1: Chào hỏi/ });
    expect(within(greetings).getByTestId('picture-waving_hand', { includeHiddenElements: true })).toBeOnTheScreen();
    const food = screen.getByRole('link', { name: /^Bài 4: Đồ ăn và đồ uống/ });
    expect(within(food).getByTestId('picture-steaming_bowl', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('marks a completed unit as completed', async () => {
    await completeEverydayUnit1();
    await renderApp('/track/everyday');

    const unit = await screen.findByRole('link', { name: 'Bài 1: Chào hỏi. Đã học xong' });
    expect(within(unit).getByText('Đã học xong')).toBeOnTheScreen();
  });

  it('opens the lesson of a unit', async () => {
    await renderApp('/track/everyday');

    await userEvent.press(await screen.findByRole('link', { name: /^Bài 1: Chào hỏi/ }));

    expect(screen).toHavePathname('/lesson/everyday-a0-u1');
  });

  it('shows a unit as completed on coming back from its lesson', async () => {
    await renderApp('/track/everyday');
    await userEvent.press(await screen.findByRole('link', { name: 'Bài 1: Chào hỏi. Chưa học' }));

    await completeEverydayUnit1();
    await testRouter.back('/track/everyday');

    expect(await screen.findByRole('link', { name: 'Bài 1: Chào hỏi. Đã học xong' })).toBeOnTheScreen();
  });

  it('still lists the units, with a message, when progress cannot be read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('storage unavailable'));
    await renderApp('/track/everyday');

    expect(
      await screen.findByText('Không đọc được tiến độ học của bạn. Bạn vẫn học được bình thường.')
    ).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Bài 1: Chào hỏi' })).toBeOnTheScreen();
  });

  it('says so for a track that does not exist, with one way back', async () => {
    await renderApp('/track/nope');

    expect(screen.getByRole('heading', { name: 'Không tìm thấy chủ đề này' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Về danh sách chủ đề' })).toBeNull();
    await userEvent.press(screen.getByRole('link', { name: 'Về trang chủ' }));
    expect(screen).toHavePathname('/');
  });
});
