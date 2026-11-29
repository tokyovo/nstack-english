import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ActionButton } from '@/components/lesson/action-button';
import { Tactile } from '@/components/tactile';
import { Colors } from '@/constants/theme';

const light = Colors.light;

// What a web browser reports for focus that came from the keyboard, or from a click.
const keyboardFocus = { target: { matches: (selector: string) => selector === ':focus-visible' } };
const mouseFocus = { target: { matches: () => false } };

async function renderTactile(props: Partial<React.ComponentProps<typeof Tactile>> = {}) {
  const onPress = jest.fn();
  await render(
    <Tactile accessibilityLabel="Bắt đầu" onPress={onPress} {...props}>
      <Text>Bắt đầu</Text>
    </Tactile>
  );
  return { button: screen.getByRole('button', { name: 'Bắt đầu' }), onPress };
}

describe('Tactile', () => {
  it('stands on a 4 px lip in the deep colour of its fill', async () => {
    const { button } = await renderTactile({ tone: 'lotus' });

    expect(button).toHaveStyle({
      backgroundColor: light.lotus.fill,
      borderBottomColor: light.lotus.lip,
      borderBottomWidth: 4,
      marginTop: 0,
      opacity: 1,
    });
  });

  it('is an ink button unless told otherwise, and a neutral card has a line-coloured lip', async () => {
    const { button } = await renderTactile();
    expect(button).toHaveStyle({ backgroundColor: light.ink.fill, borderBottomColor: light.ink.lip });

    await render(
      <Tactile tone="neutral" accessibilityLabel="Bài 1">
        <Text>Bài 1</Text>
      </Tactile>
    );
    expect(screen.getByRole('button', { name: 'Bài 1' })).toHaveStyle({
      backgroundColor: light.surface,
      borderBottomColor: light.line,
    });
  });

  it('outlines a neutral card in the line colour, so it shows on a white surface, and sinks onto its outline', async () => {
    await render(
      <Tactile tone="neutral" accessibilityLabel="Bài 1">
        <Text>Bài 1</Text>
      </Tactile>
    );
    const card = screen.getByRole('button', { name: 'Bài 1' });
    expect(card).toHaveStyle({ borderColor: light.line, borderWidth: 1, borderBottomWidth: 4, marginTop: 0 });

    await fireEvent(card, 'pressIn');
    expect(card).toHaveStyle({ borderWidth: 1, borderBottomWidth: 1, marginTop: 3 });
  });

  it('gives a coloured button no outline, only its lip', async () => {
    const { button } = await renderTactile({ tone: 'ocean' });

    expect(button).toHaveStyle({ borderWidth: 0, borderBottomWidth: 4 });
  });

  it('sinks onto its lip while pressed and rises again on release', async () => {
    const { button, onPress } = await renderTactile();

    await fireEvent(button, 'pressIn');
    expect(button).toHaveStyle({ borderBottomWidth: 0, marginTop: 4 });

    await fireEvent(button, 'pressOut');
    await fireEvent.press(button);
    expect(button).toHaveStyle({ borderBottomWidth: 4, marginTop: 0 });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows an ink focus ring for keyboard focus only', async () => {
    const { button } = await renderTactile({ tone: 'ocean' });

    await fireEvent(button, 'focus', keyboardFocus);
    expect(button).toHaveStyle({ outlineColor: light.ink.base, outlineWidth: 2, outlineStyle: 'solid' });

    await fireEvent(button, 'blur');
    expect(button).not.toHaveStyle({ outlineWidth: 2 });

    await fireEvent(button, 'focus', mouseFocus);
    expect(button).not.toHaveStyle({ outlineWidth: 2 });
  });

  it('tints a neutral card on hover', async () => {
    await render(
      <Tactile tone="neutral" accessibilityLabel="Bài 1">
        <Text>Bài 1</Text>
      </Tactile>
    );
    const card = screen.getByRole('button', { name: 'Bài 1' });

    await fireEvent(card, 'hoverIn');
    expect(card).toHaveStyle({ backgroundColor: light.ink.tint });
    await fireEvent(card, 'hoverOut');
    expect(card).toHaveStyle({ backgroundColor: light.surface });
  });

  it('when disabled, fades, keeps its lip up and ignores presses', async () => {
    const { button, onPress } = await renderTactile({ disabled: true });

    expect(button).toBeDisabled();
    expect(button).toHaveStyle({ opacity: 0.45 });
    await fireEvent(button, 'pressIn');
    await fireEvent.press(button);
    expect(button).toHaveStyle({ borderBottomWidth: 4 });
    expect(onPress).not.toHaveBeenCalled();
  });

  it('when loading, is busy with a spinner, keeps full colour and ignores presses', async () => {
    const { button, onPress } = await renderTactile({ loading: true, disabled: true });

    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(button).toHaveStyle({ opacity: 1, backgroundColor: light.ink.fill });
    expect(screen.getByTestId('tactile-loading')).toBeOnTheScreen();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('ActionButton', () => {
  it('writes its label in white on a fill and in the text colour when secondary', async () => {
    await render(
      <>
        <ActionButton label="Kiểm tra" />
        <ActionButton label="Huỷ" kind="secondary" />
        <ActionButton label="Xoá hồ sơ" kind="danger" />
      </>
    );

    expect(screen.getByText('Kiểm tra')).toHaveStyle({ color: light.onFill });
    expect(screen.getByText('Huỷ')).toHaveStyle({ color: light.text });
    expect(screen.getByRole('button', { name: 'Xoá hồ sơ' })).toHaveStyle({
      backgroundColor: light.danger.fill,
      borderBottomColor: light.danger.lip,
    });
  });

  it('keeps its label while loading', async () => {
    await render(<ActionButton label="Đang gửi…" loading />);

    expect(screen.getByRole('button', { name: 'Đang gửi…' })).toBeBusy();
  });
});
