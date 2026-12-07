import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { getColorById } from '@/features/posts/reference';
import { ColorSwatch } from './color-swatch';

const orange = getColorById(5);
if (!orange) throw new Error('Expected colour 5 in the reference data');

describe('ColorSwatch', () => {
  it('exposes the selected state and calls onPress', async () => {
    const onPress = jest.fn();

    await render(<ColorSwatch color={orange} onPress={onPress} selected />);

    const swatch = screen.getByLabelText('Рыжий');
    expect(swatch.props.accessibilityState.selected).toBe(true);

    fireEvent.press(swatch);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders an unselected swatch', async () => {
    await render(<ColorSwatch color={orange} onPress={() => {}} selected={false} />);

    expect(screen.getByLabelText('Рыжий').props.accessibilityState.selected).toBe(false);
  });
});
