import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { FeedSearch } from './feed-search';

describe('FeedSearch', () => {
  it('renders the placeholder and passes typed text', async () => {
    const onChangeText = jest.fn();
    await render(<FeedSearch onChangeText={onChangeText} onClear={() => {}} value="" />);

    expect(screen.getByPlaceholderText('Кличка, порода, окрас…')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Поиск по объявлениям'), 'корги');

    expect(onChangeText).toHaveBeenCalledWith('корги');
  });

  it('shows the clear action only when there is text', async () => {
    const { rerender } = await render(
      <FeedSearch onChangeText={() => {}} onClear={() => {}} value="" />,
    );

    expect(screen.queryByLabelText('Очистить поиск')).toBeNull();

    await rerender(<FeedSearch onChangeText={() => {}} onClear={() => {}} value="корги" />);

    expect(screen.getByLabelText('Очистить поиск')).toBeTruthy();
  });

  it('calls onClear', async () => {
    const onClear = jest.fn();
    await render(<FeedSearch onChangeText={() => {}} onClear={onClear} value="корги" />);

    await fireEvent.press(screen.getByLabelText('Очистить поиск'));

    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
