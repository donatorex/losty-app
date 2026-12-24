import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SpeciesStep } from './species-step';

describe('SpeciesStep', () => {
  it('renders the question and both species cards', async () => {
    await render(<SpeciesStep onSelect={jest.fn()} selected={null} />);

    expect(screen.getByText('Кто потерялся?')).toBeTruthy();
    expect(screen.getByText('Выберите, кто у вас пропал.')).toBeTruthy();

    const cat = screen.getByLabelText('Кошка');
    const dog = screen.getByLabelText('Собака');

    expect(cat.props.accessibilityRole).toBe('button');
    expect(cat.props.accessibilityState).toEqual({ selected: false });
    expect(dog.props.accessibilityState).toEqual({ selected: false });
    expect(screen.queryByTestId('species-check-cat', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId('species-check-dog', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText('Далее')).toBeNull();
  });

  it('reports the pressed species', async () => {
    const onSelect = jest.fn();

    await render(<SpeciesStep onSelect={onSelect} selected={null} />);

    await fireEvent.press(screen.getByLabelText('Кошка'));
    await fireEvent.press(screen.getByLabelText('Собака'));

    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenNthCalledWith(1, 'cat');
    expect(onSelect).toHaveBeenNthCalledWith(2, 'dog');
  });

  it('supports found copy while keeping the same cards', async () => {
    await render(
      <SpeciesStep
        onSelect={jest.fn()}
        selected={null}
        subtitle="Выберите, кто это."
        title="Кого вы нашли?"
      />,
    );

    expect(screen.getByText('Кого вы нашли?')).toBeTruthy();
    expect(screen.getByText('Выберите, кто это.')).toBeTruthy();
    expect(screen.getByLabelText('Кошка')).toBeTruthy();
    expect(screen.getByLabelText('Собака')).toBeTruthy();
  });

  it('marks only the selected card and shows its check badge', async () => {
    await render(<SpeciesStep onSelect={jest.fn()} selected="dog" />);

    expect(screen.getByLabelText('Собака').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Кошка').props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId('species-check-dog', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('species-check-cat', { includeHiddenElements: true })).toBeNull();
  });
});
