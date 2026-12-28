import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  MY_LOCATION_BUSY_LABEL,
  MY_LOCATION_BUTTON_HINT,
  MY_LOCATION_BUTTON_LABEL,
  MyLocationButton,
} from './my-location-button';

describe('MyLocationButton', () => {
  it('renders an accessible 44x44 glass button and handles presses', async () => {
    const onPress = jest.fn();
    await render(<MyLocationButton onPress={onPress} />);

    const button = screen.getByTestId('my-location-button');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe(MY_LOCATION_BUTTON_LABEL);
    expect(button.props.accessibilityHint).toBe(MY_LOCATION_BUTTON_HINT);
    expect(button.props.accessibilityState).toEqual({ busy: false, disabled: false });
    expect(button.props.style).toBeTruthy();

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner, blocks presses and announces busy state', async () => {
    const onPress = jest.fn();
    await render(<MyLocationButton busy onPress={onPress} />);

    const button = screen.getByTestId('my-location-button');
    expect(button.props.accessibilityLabel).toBe(MY_LOCATION_BUSY_LABEL);
    expect(button.props.accessibilityHint).toBeUndefined();
    expect(button.props.accessibilityState).toEqual({ busy: true, disabled: true });
    expect(screen.getByTestId('my-location-spinner')).toBeTruthy();

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('disables without a spinner when the map is not ready', async () => {
    const onPress = jest.fn();
    await render(<MyLocationButton disabled onPress={onPress} />);

    const button = screen.getByTestId('my-location-button');
    expect(button.props.accessibilityLabel).toBe(MY_LOCATION_BUTTON_LABEL);
    expect(button.props.accessibilityState).toEqual({ busy: false, disabled: true });
    expect(screen.queryByTestId('my-location-spinner')).toBeNull();

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
