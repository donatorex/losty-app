import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DEFAULT_FILTERS } from '@/features/posts/filters';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { useFeedUiStore } from '@/stores/feed-ui';
import { usePostFiltersStore } from '@/stores/post-filters';
import { FeedScreen } from './feed-screen';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const push = router.push as unknown as jest.Mock;

describe('FeedScreen', () => {
  beforeEach(() => {
    useFeedUiStore.setState({ query: '', sort: 'new', view: 'grid' });
    usePostFiltersStore.setState({ filters: DEFAULT_FILTERS });
    push.mockClear();
  });

  it('renders the grid by default with the search, header and tiles', async () => {
    await render(<FeedScreen />);

    expect(screen.getByPlaceholderText('Кличка, порода, окрас…')).toBeTruthy();
    expect(screen.getByText('12 объявлений')).toBeTruthy();
    expect(screen.queryByText('Сфинкс')).toBeNull();
    expect(screen.getAllByLabelText(/^Пропала кошка, /).length).toBeGreaterThan(0);
  });

  it('opens a listing from the card', async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText(/^Пропала кошка, Сфинкс/));

    expect(push).toHaveBeenCalledWith({ pathname: '/post/[id]', params: { id: 'p9' } });
  });

  it('filters by the stored query', async () => {
    useFeedUiStore.setState({ query: 'барсик' });

    await render(<FeedScreen />);

    expect(screen.getByText('1 объявление')).toBeTruthy();
    expect(screen.getByLabelText(/^Пропала кошка, Британская/)).toBeTruthy();
  });

  it('passes query-filtered posts to the sheet CTA', async () => {
    useFeedUiStore.setState({ query: 'корги' });

    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText('Фильтры, фильтры не выбраны'));

    expect(screen.getByText('Показать 1 объявление')).toBeTruthy();
  });

  it('applies the kind instantly and updates the count', async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText('Нашли'));

    expect(usePostFiltersStore.getState().filters.kind).toBe('found');
    expect(screen.getByText('6 объявлений')).toBeTruthy();
  });

  it('applies sheet filters and shows the badge and chip', async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText('Фильтры, фильтры не выбраны'));
    await fireEvent.press(screen.getByLabelText('Кошки'));
    await fireEvent.press(screen.getByLabelText('Показать 6 объявлений'));

    expect(usePostFiltersStore.getState().filters.species).toBe('cat');
    expect(screen.getByLabelText('Фильтры, активно 1')).toBeTruthy();
    expect(screen.getByLabelText('Вид: Кошки')).toBeTruthy();
  });

  it('rolls back draft changes when the sheet is closed', async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText('Фильтры, фильтры не выбраны'));
    await fireEvent.press(screen.getByLabelText('Кошки'));
    await fireEvent.press(
      screen.getByLabelText('Закрыть фильтры', { includeHiddenElements: true }),
    );

    expect(usePostFiltersStore.getState().filters.species).toBe('all');
  });

  it('clears a filter group from the chip', async () => {
    usePostFiltersStore.setState({ filters: { ...DEFAULT_FILTERS, species: 'cat' } });

    await render(<FeedScreen />);

    expect(screen.getByLabelText('Фильтры, активно 1')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Сбросить вид'));

    expect(usePostFiltersStore.getState().filters.species).toBe('all');
    expect(screen.queryByLabelText('Вид: Кошки')).toBeNull();
  });

  it('starts in the grid and switches to the list and back', async () => {
    await render(<FeedScreen />);

    expect(useFeedUiStore.getState().view).toBe('grid');
    expect(screen.queryByText('Сфинкс')).toBeNull();
    expect(screen.getByLabelText(/^Пропала кошка, Сфинкс/)).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Лента'));

    expect(useFeedUiStore.getState().view).toBe('list');
    expect(screen.getByText('Сфинкс')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Сетка'));

    expect(useFeedUiStore.getState().view).toBe('grid');
    expect(screen.queryByText('Сфинкс')).toBeNull();
    expect(screen.getByLabelText(/^Пропала кошка, Сфинкс/)).toBeTruthy();
  });

  it('opens a listing from a grid tile', async () => {
    useFeedUiStore.setState({ view: 'grid' });

    await render(<FeedScreen />);

    await fireEvent.press(screen.getByLabelText(/^Пропала кошка, Сфинкс/));

    expect(push).toHaveBeenCalledWith({ pathname: '/post/[id]', params: { id: 'p9' } });
  });

  it('applies the stored query in the grid', async () => {
    useFeedUiStore.setState({ query: 'барсик', view: 'grid' });

    await render(<FeedScreen />);

    expect(screen.getByText('1 объявление')).toBeTruthy();
    expect(screen.getByLabelText(/^Пропала кошка, Британская/)).toBeTruthy();
    expect(screen.queryByText('Британская короткошёрстная')).toBeNull();
  });

  it('renders the empty state in the grid', async () => {
    useFeedUiStore.setState({ view: 'grid' });
    usePostFiltersStore.setState({ filters: { ...DEFAULT_FILTERS, breedId: 999 } });

    await render(<FeedScreen />);

    expect(screen.getByText('Ничего не нашлось')).toBeTruthy();
  });

  it('renders a single listing with the singular counter', async () => {
    await render(<FeedScreen posts={[SAMPLE_POSTS[0]]} />);

    expect(screen.getByText('1 объявление')).toBeTruthy();
  });

  it('renders the neutral empty state when there is no data', async () => {
    await render(<FeedScreen posts={[]} />);

    expect(screen.getByText('Пока нет объявлений')).toBeTruthy();
    expect(screen.queryByLabelText('Сбросить всё')).toBeNull();
  });

  it('renders a large unpaginated list without breaking the counter', async () => {
    const posts = Array.from({ length: 1284 }, (_, index) => ({
      ...SAMPLE_POSTS[index % SAMPLE_POSTS.length],
      id: `many-${index}`,
    }));

    await render(<FeedScreen posts={posts} />);

    expect(screen.getByText('1284 объявления')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Пропала кошка, /).length).toBeGreaterThan(0);
  });

  it('resets all filters and the query from the empty state', async () => {
    usePostFiltersStore.setState({ filters: { ...DEFAULT_FILTERS, breedId: 999 } });

    await render(<FeedScreen />);

    expect(screen.getByText('Ничего не нашлось')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Сбросить всё'));

    expect(usePostFiltersStore.getState().filters).toEqual(DEFAULT_FILTERS);
    expect(useFeedUiStore.getState().query).toBe('');
  });
});
