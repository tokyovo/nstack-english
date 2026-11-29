import { act, render, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { WeekPanel } from '@/components/week-panel';

// The progress module it reads the day from also stores progress; storage is not used here.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/** The one day ringed as today, by its accessible name. */
function today(): string {
  const days = screen.getAllByRole('img').map((day) => String(day.props.accessibilityLabel));
  return days.filter((label) => label.startsWith('Hôm nay')).join(' | ');
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('WeekPanel', () => {
  it('rings the new day at local midnight while it stays open', async () => {
    // Tuesday 24 November 2026, ten seconds before midnight, local time.
    jest.setSystemTime(new Date(2026, 10, 24, 23, 59, 50));
    await render(<WeekPanel days={['2026-11-24']} />);
    expect(today()).toBe('Hôm nay, Thứ Ba: đã học');
    expect(screen.getByText('Chuỗi 1 ngày')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(15_000));

    expect(today()).toBe('Hôm nay, Thứ Tư: chưa học');
    // Yesterday still counts until today is over.
    expect(screen.getByText('Chuỗi 1 ngày')).toBeOnTheScreen();
  });

  it('rings the new day when the app comes back to the foreground on a later day', async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: () => listeners.splice(listeners.indexOf(listener), 1) };
    });
    jest.setSystemTime(new Date(2026, 10, 24, 21, 0));
    await render(<WeekPanel days={['2026-11-24']} />);
    expect(today()).toBe('Hôm nay, Thứ Ba: đã học');

    // The device slept for three nights: no timer fired, the clock moved on.
    jest.setSystemTime(new Date(2026, 10, 27, 8, 0));
    await act(() => listeners.forEach((listener) => listener('active')));

    expect(today()).toBe('Hôm nay, Thứ Sáu: chưa học');
    expect(screen.queryByText(/^Chuỗi/)).toBeNull();
  });
});
