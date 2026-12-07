import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from './chip';

describe('Chip', () => {
  it('renders the label, counter and two independent actions', async () => {
    const onPress = jest.fn();
    const onRemove = jest.fn();

    await render(
      <Chip
        accessibilityLabel="Порода: Британская короткошёрстная"
        extra="+2"
        label="Британская короткошёрстная"
        onPress={onPress}
        onRemove={onRemove}
        removeAccessibilityLabel="Сбросить породу"
        selected
      />,
    );

    expect(screen.getByText('Британская короткошёрстная')).toBeTruthy();
    expect(screen.getByText('+2')).toBeTruthy();

    const body = screen.getByLabelText('Порода: Британская короткошёрстная');
    expect(body.props.accessibilityState.selected).toBe(true);

    fireEvent.press(body);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onRemove).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText('Сбросить породу'));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
