import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { MapOrientation } from '../compass';
import {
  COMPASS_BUTTON_LABEL,
  COMPASS_MOUNTAINS_HINT,
  COMPASS_NORTH_HINT,
  MapCompass,
  compassHint,
} from './map-compass';

type HarnessProps = {
  visible: boolean;
  orientation?: MapOrientation;
  rotationValue?: number;
  onPress?: () => void;
};

function Harness({
  visible,
  orientation = 'north',
  rotationValue = 0,
  onPress = jest.fn(),
}: HarnessProps) {
  const rotation = useSharedValue(rotationValue);

  return (
    <MapCompass onPress={onPress} orientation={orientation} rotation={rotation} visible={visible} />
  );
}

describe('MapCompass', () => {
  it('provides orientation-specific hints', () => {
    expect(compassHint('north')).toBe(COMPASS_NORTH_HINT);
    expect(compassHint('mountains')).toBe(COMPASS_MOUNTAINS_HINT);
  });

  it('is hidden from accessibility and disabled when not visible', async () => {
    const onPress = jest.fn();
    await render(<Harness onPress={onPress} visible={false} />);

    const root = screen.getByTestId('map-compass-root', { includeHiddenElements: true });
    expect(root.props.accessibilityElementsHidden).toBe(true);
    expect(root.props.pointerEvents).toBe('none');

    const button = screen.getByTestId('map-compass', { includeHiddenElements: true });
    expect(button.props.accessibilityLabel).toBe(COMPASS_BUTTON_LABEL);
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityHint).toBe(COMPASS_NORTH_HINT);
    expect(button.props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders a visible 44x44 glass button and handles presses', async () => {
    const onPress = jest.fn();
    await render(<Harness onPress={onPress} visible />);

    const root = screen.getByTestId('map-compass-root');
    expect(root.props.accessibilityElementsHidden).toBe(false);
    expect(root.props.pointerEvents).toBe('auto');

    const button = screen.getByTestId('map-compass');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe(COMPASS_BUTTON_LABEL);
    expect(button.props.accessibilityHint).toBe(COMPASS_NORTH_HINT);

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('updates the hint for the mountains-up orientation', async () => {
    await render(<Harness orientation="mountains" rotationValue={-180} visible />);

    expect(screen.getByTestId('map-compass').props.accessibilityHint).toBe(COMPASS_MOUNTAINS_HINT);
  });

  it('hides again after visibility turns off', async () => {
    const view = await render(<Harness visible />);
    expect(screen.getByTestId('map-compass-root').props.accessibilityElementsHidden).toBe(false);

    await view.rerender(<Harness visible={false} />);

    expect(
      screen.getByTestId('map-compass-root', { includeHiddenElements: true }).props
        .accessibilityElementsHidden,
    ).toBe(true);
    expect(
      screen.getByTestId('map-compass', { includeHiddenElements: true }).props.accessibilityState,
    ).toEqual({ disabled: true });
  });
});
