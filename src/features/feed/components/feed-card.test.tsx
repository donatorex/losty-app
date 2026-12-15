import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { FeedCard } from './feed-card';

const post = SAMPLE_POSTS[0];

describe('FeedCard', () => {
  it('renders the title, breed and meta', async () => {
    await render(<FeedCard onPress={() => {}} post={post} />);

    expect(screen.getByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText('Британская короткошёрстная')).toBeTruthy();
    expect(screen.getByText(/ · .*(км|м)$/)).toBeTruthy();
  });

  it('exposes title, breed and meta to assistive tech', async () => {
    await render(<FeedCard onPress={() => {}} post={post} />);

    const card = screen.getByLabelText(/^Пропала кошка, Британская короткошёрстная/);

    expect(card.props.accessibilityRole).toBe('button');
  });

  it('omits the breed row when the breed is empty', async () => {
    await render(<FeedCard onPress={() => {}} post={{ ...post, breed: '' }} />);

    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
    expect(screen.getByText('Пропала кошка')).toBeTruthy();
  });

  it('keeps a long breed in a single line', async () => {
    const breed = 'Очень длинное название породы, которое не должно ломать карточку';
    await render(<FeedCard onPress={() => {}} post={{ ...post, breed }} />);

    const breedText = screen.getByText(breed);
    expect(breedText.props.numberOfLines).toBe(1);
    expect(breedText.props.ellipsizeMode).toBe('tail');
  });

  it('keeps the layout without a photo, breed or nearby coordinates', async () => {
    await render(
      <FeedCard
        onPress={() => {}}
        post={{ ...post, breed: '', photo: undefined, lng: 76.75, lat: 43.05 }}
      />,
    );

    expect(screen.getByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText(/ · .*км$/)).toBeTruthy();
    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
  });

  it('accepts a custom meta line without distance', async () => {
    await render(<FeedCard meta="30 мин назад" onPress={() => {}} post={post} />);

    expect(screen.getByText('30 мин назад')).toBeTruthy();
    expect(screen.queryByText(/км/)).toBeNull();
  });

  it('calls onPress when the card is pressed', async () => {
    const onPress = jest.fn();
    await render(<FeedCard onPress={onPress} post={post} />);

    await fireEvent.press(screen.getByLabelText(/^Пропала кошка, Британская/));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
