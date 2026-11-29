import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { createAudioPlayer } from 'expo-audio';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';

import { burstSquare, Celebration } from '@/components/celebration';
import { GridCell } from '@/constants/theme';

// The stand-in in __mocks__/expo-audio.ts.
jest.mock('expo-audio');

const { players } = jest.requireMock<typeof import('../../__mocks__/expo-audio')>('expo-audio');
const celebrateSound = { testUri: 'assets/sounds/celebrate.mp3' };

/** All the card's text (count, label, score and message) as laid out on a 390 px phone: 290 x 200. */
const TEXT_BLOCK = { x: 34, y: 34, width: 290, height: 200 };

async function renderCelebration() {
  await render(
    <Celebration hue="lotus" burst={['lotus']} count={8} label="từ mới đã học">
      <Text>Bạn trả lời đúng 15/16 câu.</Text>
      <Text>Học lại bài này bất cứ lúc nào để nhớ lâu hơn.</Text>
    </Celebration>,
  );
  // The reduced-motion setting is read asynchronously.
  await act(() => Promise.resolve());
  await fireEvent(screen.getByTestId('celebration-text'), 'layout', { nativeEvent: { layout: TEXT_BLOCK } });
}

type Rect = { left: number; top: number; right: number; bottom: number };

/** Each square as drawn, in the text block's coordinates: its centre plus half its scaled size. */
function drawnSquares(): Rect[] {
  return screen.getAllByTestId('burst-square', { includeHiddenElements: true }).map((square) => {
    const transform = StyleSheet.flatten(square.props.style).transform as Record<string, number | string>[];
    const value = (key: string) => Number(transform.find((part) => key in part)?.[key] ?? 0);
    const centreX = value('translateX') + GridCell / 2;
    const centreY = value('translateY') + GridCell / 2;
    const half = (GridCell * value('scale')) / 2;
    return { left: centreX - half, top: centreY - half, right: centreX + half, bottom: centreY + half };
  });
}

function overlapsTextBlock(square: Rect): boolean {
  return square.right > 0 && square.left < TEXT_BLOCK.width && square.bottom > 0 && square.top < TEXT_BLOCK.height;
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
  // A screen's 60 frames a second; the preset's stand-in runs one every millisecond of fake time,
  // which redraws the 16 squares 1600 times a burst instead of about 100.
  jest
    .spyOn(globalThis, 'requestAnimationFrame')
    .mockImplementation((callback) => setTimeout(() => callback(Date.now()), 1000 / 60) as unknown as number);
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

  it('keeps every square clear of all the card text (count, label, score, message) at every frame', async () => {
    await renderCelebration();
    const block = within(screen.getByTestId('celebration-text'));
    expect(block.getByTestId('words-count')).toBeOnTheScreen();
    for (const text of ['từ mới đã học', 'Bạn trả lời đúng 15/16 câu.', /^Học lại bài này/]) {
      expect(block.getByText(text)).toBeOnTheScreen();
    }

    // 1.6 s in steps of 0.05 of the burst.
    for (let step = 1; step < 20; step++) {
      await wait(80);
      const squares = drawnSquares();
      expect(squares).toHaveLength(16);
      expect(squares.filter(overlapsTextBlock)).toEqual([]);
    }
  });

  it('plans every square clear of a narrow, a wide or a tall text block at each step of 0.05 to the end', () => {
    for (const box of [{ width: 40, height: 92 }, { width: 150, height: 92 }, TEXT_BLOCK, { width: 320, height: 260 }]) {
      for (let step = 1; step <= 20; step++) {
        for (let index = 0; index < 16; index++) {
          const { x, y, scale } = burstSquare(index, step / 20, box);
          const half = (GridCell * scale) / 2;
          const inside = x + half > 0 && x - half < box.width && y + half > 0 && y - half < box.height;
          expect({ box, step, index, inside }).toEqual({ box, step, index, inside: false });
        }
      }
    }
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
