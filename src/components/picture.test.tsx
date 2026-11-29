import { render, screen } from '@testing-library/react-native';

import { Picture } from '@/components/picture';
import { pictureFiles } from '@/pictures/files';

describe('Picture', () => {
  it('draws the shipped file of its slug at the given size, hidden from screen readers', async () => {
    await render(<Picture slug="cat_face" size={96} />);

    const image = screen.getByTestId('picture-cat_face', { includeHiddenElements: true });
    expect(image.props.source).toEqual(pictureFiles.cat_face);
    expect(image).toHaveStyle({ width: 96, height: 96 });
    expect(screen.queryByTestId('picture-cat_face')).toBeNull();
  });

  it('draws nothing for a slug the app does not ship, such as one from a newer server', async () => {
    await render(<Picture slug="dragon_face" size={96} />);

    expect(screen.queryByTestId('picture-dragon_face', { includeHiddenElements: true })).toBeNull();
  });
});
