import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { BreedPicker } from './breed-picker';

type PickerOverrides = {
  selectedBreedId?: number | null;
  showAnyOption?: boolean;
  backAccessibilityLabel?: string;
};

async function renderPicker(overrides: PickerOverrides = {}) {
  const onSelect = jest.fn();
  const onBack = jest.fn();

  await render(
    <BreedPicker
      backAccessibilityLabel={overrides.backAccessibilityLabel}
      onBack={onBack}
      onSelect={onSelect}
      selectedBreedId={overrides.selectedBreedId ?? null}
      showAnyOption={overrides.showAnyOption}
      species="cat"
    />,
  );

  return { onBack, onSelect };
}

describe('BreedPicker', () => {
  it('keeps the any-breed option and filter back label by default', async () => {
    const { onBack, onSelect } = await renderPicker();

    expect(screen.getByLabelText('Любая порода')).toBeTruthy();
    expect(screen.getByLabelText('Назад к фильтрам')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Любая порода'));
    await fireEvent.press(screen.getByLabelText('Назад к фильтрам'));

    expect(onSelect).toHaveBeenCalledWith(null);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('hides the any-breed option and uses a custom back label', async () => {
    const { onBack, onSelect } = await renderPicker({
      showAnyOption: false,
      backAccessibilityLabel: 'Назад',
    });

    expect(screen.queryByText('Любая порода')).toBeNull();
    expect(screen.getByLabelText('Назад')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Поиск породы'), 'мейн');
    await fireEvent.press(screen.getByLabelText('Мейн-кун'));

    expect(onSelect).toHaveBeenCalledWith(4);

    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
