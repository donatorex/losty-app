import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_FILTERS } from '@/features/posts/filters';
import { FeedHeader } from './feed-header';

const noop = () => {};

describe('FeedHeader', () => {
  it('renders the kind segment, sort tabs and count', async () => {
    await render(
      <FeedHeader
        count={12}
        filters={DEFAULT_FILTERS}
        onClearGroup={noop}
        onKindChange={noop}
        onOpenSheet={noop}
        onSortChange={noop}
        sort="new"
        view="list"
        onViewChange={noop}
      />,
    );

    expect(screen.getByLabelText('Все').props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText('Сначала новые').props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText('Ближайшие').props.accessibilityState.selected).toBe(false);
    expect(screen.getByText('12 объявлений')).toBeTruthy();
  });

  it('changes the kind and sort mode', async () => {
    const onKindChange = jest.fn();
    const onSortChange = jest.fn();

    await render(
      <FeedHeader
        count={0}
        filters={DEFAULT_FILTERS}
        onClearGroup={noop}
        onKindChange={onKindChange}
        onOpenSheet={noop}
        onSortChange={onSortChange}
        sort="new"
        view="list"
        onViewChange={noop}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Нашли'));
    await fireEvent.press(screen.getByLabelText('Ближайшие'));

    expect(onKindChange).toHaveBeenCalledWith('found');
    expect(onSortChange).toHaveBeenCalledWith('distance');
  });

  it('renders the view toggle and switches the mode', async () => {
    const onViewChange = jest.fn();

    await render(
      <FeedHeader
        count={12}
        filters={DEFAULT_FILTERS}
        onClearGroup={noop}
        onKindChange={noop}
        onOpenSheet={noop}
        onSortChange={noop}
        onViewChange={onViewChange}
        sort="new"
        view="list"
      />,
    );

    expect(screen.getByLabelText('Лента').props.accessibilityState.selected).toBe(true);

    await fireEvent.press(screen.getByLabelText('Сетка'));

    expect(onViewChange).toHaveBeenCalledWith('grid');
  });

  it('renders active chips and clears the group', async () => {
    const onClearGroup = jest.fn();

    const view = await render(
      <FeedHeader
        count={2}
        filters={{ ...DEFAULT_FILTERS, species: 'cat', breedId: 2 }}
        onClearGroup={onClearGroup}
        onKindChange={noop}
        onOpenSheet={noop}
        onSortChange={noop}
        sort="distance"
        view="list"
        onViewChange={noop}
      />,
    );

    expect(view.getByLabelText('Вид: Кошки')).toBeTruthy();
    expect(view.getByLabelText('Порода: Британская короткошёрстная')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Сбросить породу'));

    expect(onClearGroup).toHaveBeenCalledWith('breed');
  });
});
