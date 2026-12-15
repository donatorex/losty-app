import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { filterByQuery } from '@/features/feed/feed-search';
import { DEFAULT_FILTERS, resetSecondaryFilters } from '@/features/posts/filters';
import { SAMPLE_POSTS } from '@/features/posts/sample-posts';
import { FilterSheet } from './filter-sheet';

const baseProps = {
  visible: true,
  posts: SAMPLE_POSTS,
  filters: DEFAULT_FILTERS,
  onApply: () => {},
  onReset: () => {},
  onClose: () => {},
};

describe('FilterSheet', () => {
  it('counts the query-filtered posts passed by the feed', async () => {
    const onApply = jest.fn();
    const posts = filterByQuery(SAMPLE_POSTS, 'корги');

    await render(<FilterSheet {...baseProps} onApply={onApply} posts={posts} />);

    expect(screen.getByText('Показать 1 объявление')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Показать 1 объявление'));

    expect(onApply).toHaveBeenCalledWith(DEFAULT_FILTERS);
  });

  it('applies the draft filters on CTA', async () => {
    const onApply = jest.fn();

    await render(<FilterSheet {...baseProps} onApply={onApply} />);

    await fireEvent.press(screen.getByLabelText('Кошки'));

    expect(screen.getByText('Показать 6 объявлений')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Показать 6 объявлений'));

    expect(onApply).toHaveBeenCalledWith({
      ...DEFAULT_FILTERS,
      species: 'cat',
      breedId: null,
    });
  });

  it('applies reset immediately and keeps the kind', async () => {
    const filters = {
      ...DEFAULT_FILTERS,
      kind: 'found' as const,
      species: 'cat' as const,
      breedId: 2,
      colorIds: [5],
      sex: 'male' as const,
    };
    const onReset = jest.fn();

    await render(<FilterSheet {...baseProps} filters={filters} onReset={onReset} />);

    await fireEvent.press(screen.getByLabelText('Сбросить фильтры'));

    expect(onReset).toHaveBeenCalledWith(resetSecondaryFilters(filters));
  });

  it('closes without applying the draft', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();

    await render(<FilterSheet {...baseProps} onApply={onApply} onClose={onClose} />);

    await fireEvent.press(screen.getByLabelText('Кошки'));
    await fireEvent.press(
      screen.getByLabelText('Закрыть фильтры', { includeHiddenElements: true }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });

  it('disables the CTA and shows a hint for zero results', async () => {
    const onApply = jest.fn();

    await render(<FilterSheet {...baseProps} onApply={onApply} posts={[]} />);

    const cta = screen.getByLabelText('Показать 0 объявлений');

    expect(cta.props.accessibilityState.disabled).toBe(true);
    expect(screen.getByText('Ничего не нашлось. Измените фильтры или сбросьте')).toBeTruthy();
  });
});
