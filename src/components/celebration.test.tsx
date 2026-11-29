import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createAudioPlayer } from 'expo-audio';
import { AccessibilityInfo } from 'react-native';

import { Celebration } from '@/components/celebration';

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const { players } = jest.requireMock<typeof import('../../__mocks__/expo-audio')>('expo-audio');
const celebrateSound = { testUri: 'assets/sounds/celebrate.mp3' };

async function renderCelebration() {
  await render(<Celebration hue="lotus" burst={['lotus']} count={8} label="từ mới đã học" />);
  // The reduced-motion setting is read asynchronously.
  await act(() => Promise.resolve());
}

/** The number shown for the words learned. */
function shownCount(): string {
  return String(screen.getByTestId('words-count').props.children);
}

async function wait(ms: number) {
  await act(() => jest.advanceTimersByTime(ms));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  players.length = 0;
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Celebration', () => {
  it('plays the rising sound once when it appears', async () => {
    await renderCelebration();
    await wait(2000);

    expect(jest.mocked(createAudioPlayer).mock.calls).toEqual([[celebrateSound]]);
    expect(players[0].play).toHaveBeenCalledTimes(1);
  });

  it('shows 0, not the final count, before the motion setting is read', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValueOnce(new Promise(() => {}));
    await render(<Celebration hue="lotus" burst={['lotus']} count={8} label="từ mới đã học" />);

    expect(shownCount()).toBe('0');
  });

  it('bursts ô-ly squares for 1.6 s while the words learned count up from 0', async () => {
    await renderCelebration();

    expect(screen.getByTestId('burst', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(shownCount()).toBe('0');
    await wait(600);
    expect(screen.getByTestId('burst', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(Number(shownCount())).toBeGreaterThan(0);
    expect(Number(shownCount())).toBeLessThan(8);
    await wait(1100);
    expect(screen.queryByTestId('burst', { includeHiddenElements: true })).toBeNull();
    expect(shownCount()).toBe('8');
    expect(screen.getByText('từ mới đã học')).toBeOnTheScreen();
  });

  it('a tap cuts the burst and the count-up, not the sound', async () => {
    await renderCelebration();
    await wait(300);

    await fireEvent.press(screen.getByTestId('celebration'));

    expect(screen.queryByTestId('burst', { includeHiddenElements: true })).toBeNull();
    expect(shownCount()).toBe('8');
    expect(players[0].remove).not.toHaveBeenCalled();
  });

  it('with reduced motion shows no burst and no count-up, and still plays the sound', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await renderCelebration();

    expect(screen.queryByTestId('burst', { includeHiddenElements: true })).toBeNull();
    expect(shownCount()).toBe('8');
    expect(jest.mocked(createAudioPlayer).mock.calls).toEqual([[celebrateSound]]);
  });
});
