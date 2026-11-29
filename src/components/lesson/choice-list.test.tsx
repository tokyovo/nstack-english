import { render, screen } from '@testing-library/react-native';

import { ChoiceList } from '@/components/lesson/choice-list';

const pictures: Record<string, string> = { mẹ: 'woman', 'ông': 'old_man', 'bà': 'old_woman' };
const pictureOf = (option: string) => pictures[option];

async function renderChoices(options: string[]) {
  await render(<ChoiceList options={options} answer={options[0]} english={false} onCheck={jest.fn()} pictureOf={pictureOf} />);
}

describe('ChoiceList', () => {
  it('shows a picture on every option when every option has one', async () => {
    await renderChoices(['mẹ', 'ông', 'bà']);

    for (const slug of ['woman', 'old_man', 'old_woman']) {
      expect(screen.getByTestId(`picture-${slug}`, { includeHiddenElements: true })).toBeOnTheScreen();
    }
  });

  it('shows no pictures when one option has none, so no option looks more likely', async () => {
    await renderChoices(['mẹ', 'bố', 'ông']);

    expect(screen.getByRole('button', { name: 'bố' })).toBeOnTheScreen();
    expect(screen.queryByTestId(/^picture-/, { includeHiddenElements: true })).toBeNull();
  });
});
