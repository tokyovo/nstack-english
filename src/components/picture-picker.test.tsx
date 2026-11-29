import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { PicturePicker } from '@/components/picture-picker';
import { PROFILE_PICTURES, type ProfilePicture } from '@/profiles/child-profile';

// The pictures in order: Mèo, Chó, Thỏ, Gấu, Gấu trúc, Cáo, Hổ, Gấu túi.
const [cat, dog] = PROFILE_PICTURES;

function Picker({ initial }: { initial: ProfilePicture }) {
  const [value, setValue] = useState(initial);
  return <PicturePicker nativeID="picture" label="Hình của bé" value={value} onChange={setValue} />;
}

const radio = (name: string) => screen.getByRole('radio', { name });

/** The accessible name of the option focus was last sent to (a screen reader's focus on native). */
function watchFocus() {
  const send = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
  return () => {
    const [target, event] = send.mock.lastCall ?? [];
    return event === 'focus' ? (target as unknown as { props: { accessibilityLabel?: string } }).props.accessibilityLabel : undefined;
  };
}

afterEach(() => jest.restoreAllMocks());

describe('PicturePicker', () => {
  it('is one Tab stop: the selected picture', async () => {
    await render(<Picker initial={dog} />);

    expect(radio('Chó').props.tabIndex).toBe(0);
    for (const name of ['Mèo', 'Thỏ', 'Gấu túi']) expect(radio(name).props.tabIndex).toBe(-1);
  });

  it('Right and Down select and focus the next picture, wrapping after the last', async () => {
    await render(<Picker initial={cat} />);
    const focused = watchFocus();

    await fireEvent(radio('Mèo'), 'keyDown', { nativeEvent: { key: 'ArrowRight' }, preventDefault() {} });
    expect(radio('Chó')).toBeChecked();
    expect(radio('Mèo')).not.toBeChecked();
    expect(radio('Chó').props.tabIndex).toBe(0);
    expect(focused()).toBe('Chó');

    await fireEvent(radio('Chó'), 'keyDown', { nativeEvent: { key: 'ArrowDown' }, preventDefault() {} });
    expect(radio('Thỏ')).toBeChecked();
    expect(focused()).toBe('Thỏ');
  });

  it('Left and Up select and focus the previous picture, wrapping before the first', async () => {
    await render(<Picker initial={cat} />);
    const focused = watchFocus();

    await fireEvent(radio('Mèo'), 'keyDown', { nativeEvent: { key: 'ArrowLeft' }, preventDefault() {} });
    expect(radio('Gấu túi')).toBeChecked();
    expect(focused()).toBe('Gấu túi');

    await fireEvent(radio('Gấu túi'), 'keyDown', { nativeEvent: { key: 'ArrowUp' }, preventDefault() {} });
    expect(radio('Hổ')).toBeChecked();
    expect(focused()).toBe('Hổ');
  });

  it('leaves other keys alone', async () => {
    await render(<Picker initial={cat} />);

    await fireEvent(radio('Mèo'), 'keyDown', { nativeEvent: { key: 'Tab' }, preventDefault() {} });
    expect(radio('Mèo')).toBeChecked();
  });

  it('offers a screen reader next and previous actions that move the choice', async () => {
    await render(<Picker initial={cat} />);
    const focused = watchFocus();
    const actions = radio('Mèo').props.accessibilityActions as { name: string; label: string }[];
    expect(actions.map((action) => action.label)).toEqual(['Hình tiếp theo', 'Hình trước']);

    await fireEvent(radio('Mèo'), 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
    expect(radio('Chó')).toBeChecked();
    expect(focused()).toBe('Chó');

    await fireEvent(radio('Chó'), 'accessibilityAction', { nativeEvent: { actionName: 'previous' } });
    expect(radio('Mèo')).toBeChecked();
  });
});
