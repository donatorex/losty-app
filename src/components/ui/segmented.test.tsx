import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Segmented } from './segmented';

const OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'lost', label: 'Пропали' },
  { value: 'found', label: 'Нашли' },
] as const;

describe('Segmented', () => {
  it('exposes the selected option to assistive tech', async () => {
    await render(<Segmented onChange={() => {}} options={OPTIONS} value="lost" />);

    expect(screen.getByLabelText('Все').props.accessibilityState.selected).toBe(false);
    expect(screen.getByLabelText('Пропали').props.accessibilityState.selected).toBe(true);
  });

  it('calls onChange with the pressed value', async () => {
    const onChange = jest.fn();
    await render(<Segmented onChange={onChange} options={OPTIONS} value="all" />);

    fireEvent.press(screen.getByLabelText('Нашли'));

    expect(onChange).toHaveBeenCalledWith('found');
  });

  it('marks every option disabled when the control is disabled', async () => {
    await render(<Segmented disabled onChange={() => {}} options={OPTIONS} value="all" />);

    expect(screen.getByLabelText('Все').props.accessibilityState.disabled).toBe(true);
  });
});
