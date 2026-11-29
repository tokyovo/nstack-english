import { fireEvent, render, screen } from '@testing-library/react-native';

import { TypeAnswer } from '@/components/lesson/type-answer';
import { TextField } from '@/components/text-field';
import { Colors } from '@/constants/theme';

const light = Colors.light;

// One focus indication: the browser's outline is off and a 2 px border in Tactile's focus colour shows instead.
describe('Focus on a text input', () => {
  it('a focused TextField has no outline and a 2 px ink border', async () => {
    await render(<TextField nativeID="name" label="Tên gọi của bé" />);
    const input = screen.getByLabelText('Tên gọi của bé');

    await fireEvent(input, 'focus');

    expect(input).toHaveStyle({ outlineWidth: 0, borderWidth: 2, borderColor: light.ink.base });
  });

  it('a focused TextField in error keeps the danger border, still without an outline', async () => {
    await render(<TextField nativeID="name" label="Tên gọi của bé" error="Hãy nhập tên gọi cho bé." />);
    const input = screen.getByLabelText('Tên gọi của bé');

    await fireEvent(input, 'focus');

    expect(input).toHaveStyle({ outlineWidth: 0, borderWidth: 2, borderColor: light.danger.text });
  });

  it('a focused TypeAnswer input has no outline and a 2 px ink border', async () => {
    await render(
      <TypeAnswer
        exercise={{ id: 'x-1', type: 'type_answer', prompt: 'mèo', answer: 'cat' }}
        answered={false}
        onCheck={() => {}}
      />
    );
    const input = screen.getByTestId('answer-input');

    await fireEvent(input, 'focus');

    expect(input).toHaveStyle({ outlineWidth: 0, borderWidth: 2, borderColor: light.ink.base });
  });
});
