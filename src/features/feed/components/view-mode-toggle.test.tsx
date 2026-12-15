import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ViewModeToggle } from './view-mode-toggle';

describe('ViewModeToggle', () => {
  it('exposes the active mode to assistive tech', async () => {
    await render(<ViewModeToggle onChange={() => {}} value="list" />);

    expect(screen.getByLabelText('Лента').props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText('Сетка').props.accessibilityState.selected).toBe(false);
  });

  it('switches to the grid', async () => {
    const onChange = jest.fn();
    await render(<ViewModeToggle onChange={onChange} value="list" />);

    await fireEvent.press(screen.getByLabelText('Сетка'));

    expect(onChange).toHaveBeenCalledWith('grid');
  });

  it('switches back to the list', async () => {
    const onChange = jest.fn();
    await render(<ViewModeToggle onChange={onChange} value="grid" />);

    await fireEvent.press(screen.getByLabelText('Лента'));

    expect(onChange).toHaveBeenCalledWith('list');
  });
});
