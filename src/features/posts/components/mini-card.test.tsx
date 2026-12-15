import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { PostSummary } from '@/features/posts/sample-posts';
import { MiniCard } from './mini-card';

const post: PostSummary = {
  id: 'p1',
  kind: 'lost',
  species: 'cat',
  sex: 'female',
  petName: 'Барсик',
  breedId: 2,
  colorIds: [4, 7],
  breed: 'Британская короткошёрстная',
  eventAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  distanceMeters: 1200,
  lng: 76.9551,
  lat: 43.2328,
};

describe('MiniCard', () => {
  it('renders the title, breed, meta and open action', async () => {
    await render(
      <MiniCard open onDismiss={() => {}} onHidden={() => {}} onOpen={() => {}} post={post} />,
    );

    expect(screen.getByText('Пропала кошка')).toBeTruthy();
    expect(screen.getByText('Британская короткошёрстная')).toBeTruthy();
    expect(screen.getByText('2 ч назад · 1,2 км')).toBeTruthy();
    expect(screen.getByLabelText('Открыть объявление: Пропала кошка')).toBeTruthy();
  });

  it('calls onOpen when the card is pressed', async () => {
    const onOpen = jest.fn();
    await render(
      <MiniCard open onDismiss={() => {}} onHidden={() => {}} onOpen={onOpen} post={post} />,
    );

    fireEvent.press(screen.getByLabelText('Открыть объявление: Пропала кошка'));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('renders without a photo or breed', async () => {
    await render(
      <MiniCard
        open
        onDismiss={() => {}}
        onHidden={() => {}}
        onOpen={() => {}}
        post={{ ...post, breed: '', photo: undefined }}
      />,
    );

    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
    expect(screen.getByText('Пропала кошка')).toBeTruthy();
  });
});
