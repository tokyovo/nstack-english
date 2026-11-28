import AsyncStorage from '@react-native-async-storage/async-storage';
import { userEvent } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';

import NotFoundScreen from '@/app/+not-found';
import HomeScreen from '@/app/index';
import LessonScreen from '@/app/lesson/[unitId]';
import TrackScreen from '@/app/track/[track]';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

function StackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function renderApp(initialUrl: string) {
  return renderRouter(
    {
      _layout: StackLayout,
      index: HomeScreen,
      'track/[track]': TrackScreen,
      'lesson/[unitId]': LessonScreen,
      '+not-found': NotFoundScreen,
    },
    { initialUrl }
  );
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Not found', () => {
  it.each([
    ['an address the app does not have', '/nowhere', 'Không tìm thấy trang này'],
    ['a lesson that does not exist', '/lesson/nope', 'Không tìm thấy bài học này.'],
    ['a track that does not exist', '/track/nope', 'Không tìm thấy chủ đề này'],
  ])('says so for %s, with a picture and a button home', async (_, path, heading) => {
    await renderApp(path);

    expect(await screen.findByRole('heading', { name: heading })).toBeOnTheScreen();
    expect(screen.getByTestId('picture-thinking_face', { includeHiddenElements: true })).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('home'));
    expect(screen).toHavePathname('/');
  });
});
