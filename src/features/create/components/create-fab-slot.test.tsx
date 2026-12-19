import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { useCreateMenuStore } from '@/stores/create-menu';
import { CreateFabSlot, measureFabSlot } from './create-fab-slot';

describe('measureFabSlot', () => {
  it('measures the invisible tab-bar slot in window coordinates', () => {
    const onMeasured = jest.fn();
    const node = {
      measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
        callback(170.5, 783.5, 52, 52),
    };

    measureFabSlot(node, onMeasured);

    expect(onMeasured).toHaveBeenCalledWith({ x: 170.5, y: 783.5, width: 52, height: 52 });
  });

  it('does nothing without a node', () => {
    const onMeasured = jest.fn();

    measureFabSlot(null, onMeasured);

    expect(onMeasured).not.toHaveBeenCalled();
  });
});

describe('CreateFabSlot', () => {
  beforeEach(() => {
    useCreateMenuStore.getState().reset();
  });

  it('renders an invisible non-interactive placeholder', async () => {
    await render(<CreateFabSlot />);

    expect(screen.getByTestId('create-fab-slot', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByLabelText('Создать')).toBeNull();
  });
});
