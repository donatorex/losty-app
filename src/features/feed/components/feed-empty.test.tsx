import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { FeedEmpty } from './feed-empty';

describe('FeedEmpty', () => {
  it('offers a reset when the filters match nothing', async () => {
    const onReset = jest.fn();
    await render(<FeedEmpty filtered onReset={onReset} />);

    expect(screen.getByText('Ничего не нашлось')).toBeTruthy();
    expect(screen.getByText('Попробуйте изменить запрос или сбросить фильтры.')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Сбросить всё'));

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('stays neutral when there is no data at all', async () => {
    await render(<FeedEmpty filtered={false} onReset={() => {}} />);

    expect(screen.getByText('Пока нет объявлений')).toBeTruthy();
    expect(screen.queryByLabelText('Сбросить всё')).toBeNull();
  });
});
