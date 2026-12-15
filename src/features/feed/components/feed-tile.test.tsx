import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { FeedTile } from './feed-tile';

const post = SAMPLE_POSTS[0];

describe('FeedTile', () => {
  it('renders only a photo with a full accessibility label', async () => {
    await render(<FeedTile onPress={() => {}} post={post} width={130} />);

    expect(screen.getByLabelText(/^Пропала кошка, Британская короткошёрстная, /)).toBeTruthy();
    expect(screen.queryByText('Пропала кошка')).toBeNull();
    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
  });

  it('omits the breed from the label when empty', async () => {
    await render(<FeedTile onPress={() => {}} post={{ ...post, breed: '' }} width={130} />);

    expect(screen.getByLabelText(/^Пропала кошка, /)).toBeTruthy();
    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
  });

  it('keeps the square layout without a photo', async () => {
    await render(<FeedTile onPress={() => {}} post={{ ...post, photo: undefined }} width={130} />);

    expect(screen.getByLabelText(/^Пропала кошка/)).toBeTruthy();
  });

  it('opens the listing on press', async () => {
    const onPress = jest.fn();
    await render(<FeedTile onPress={onPress} post={post} width={130} />);

    await fireEvent.press(screen.getByLabelText(/^Пропала кошка/));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
