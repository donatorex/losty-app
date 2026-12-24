import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ANIMAL_COLORS } from '@/features/posts/reference';
import { setReducedMotionForTest } from '@/test/reanimated-mock';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { RequiredStep } from './required-step';
import type { RequiredStepProps } from './required-step';

const EVENT_AT = new Date(2026, 11, 22, 14, 5, 0, 0).toISOString();

type RenderOverrides = Partial<RequiredStepProps>;

async function renderStep(overrides: RenderOverrides = {}) {
  const props: RequiredStepProps = {
    species: 'cat',
    breedId: null,
    sex: null,
    colorIds: [],
    eventAt: EVENT_AT,
    error: null,
    highlightedField: null,
    onChangeBreedId: jest.fn(),
    onChangeSex: jest.fn(),
    onToggleColor: jest.fn(),
    onChangeEventAt: jest.fn(),
    onFieldLayout: jest.fn(),
    ...overrides,
  };

  await render(
    <SafeAreaTestProvider>
      <RequiredStep {...props} />
    </SafeAreaTestProvider>,
  );

  return props;
}

describe('RequiredStep', () => {
  afterEach(() => {
    setReducedMotionForTest(false);
  });

  it('renders the intro, labels, color hint and current date/time', async () => {
    await renderStep();

    expect(screen.getByText('Расскажите о питомце')).toBeTruthy();
    expect(
      screen.getByText(
        'Порода, пол, окрас и время пропажи – эта информация поможет быстрее найти вашего питомца',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Порода')).toBeTruthy();
    expect(screen.getByText('Пол')).toBeTruthy();
    expect(screen.getByText('Окрас')).toBeTruthy();
    expect(screen.getByText('до 3')).toBeTruthy();
    expect(screen.getByText('Дата и время пропажи')).toBeTruthy();
    expect(screen.getByText('Выберите породу')).toBeTruthy();
    expect(screen.getByText('22.12.2026')).toBeTruthy();
    expect(screen.getByText('14:05')).toBeTruthy();
    expect(screen.getByLabelText('Мальчик')).toBeTruthy();
    expect(screen.getByLabelText('Девочка')).toBeTruthy();

    for (const color of ANIMAL_COLORS) {
      expect(screen.getByLabelText(color.name)).toBeTruthy();
    }
  });

  it('shows the selected breed name from the reference', async () => {
    await renderStep({ breedId: 4 });

    expect(screen.getByText('Мейн-кун')).toBeTruthy();
  });

  it('selects sex without toggling', async () => {
    const props = await renderStep({ sex: 'male' });

    const male = screen.getByLabelText('Мальчик');
    const female = screen.getByLabelText('Девочка');

    expect(male.props.accessibilityState).toEqual({ selected: true });
    expect(female.props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(male);
    await fireEvent.press(female);

    expect(props.onChangeSex).toHaveBeenNthCalledWith(1, 'male');
    expect(props.onChangeSex).toHaveBeenNthCalledWith(2, 'female');
  });

  it('toggles selected colors and calls onToggleColor', async () => {
    const props = await renderStep({ colorIds: [1, 2] });

    expect(screen.getByLabelText('Чёрный').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Серый').props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(screen.getByLabelText('Чёрный'));
    await fireEvent.press(screen.getByLabelText('Серый'));

    expect(props.onToggleColor).toHaveBeenNthCalledWith(1, 1);
    expect(props.onToggleColor).toHaveBeenNthCalledWith(2, 3);
  });

  it('blocks a fourth color and hides the message after the timeout', async () => {
    jest.useFakeTimers();

    try {
      const props = await renderStep({ colorIds: [1, 2, 3] });

      await fireEvent.press(screen.getByLabelText('Голубой'));

      expect(props.onToggleColor).not.toHaveBeenCalled();
      expect(screen.getByText('Можно выбрать не больше 3 окрасов')).toBeTruthy();
      expect(screen.getByTestId('color-limit-message').props.accessibilityRole).toBe('alert');

      await act(() => {
        jest.advanceTimersByTime(1900);
      });

      expect(screen.queryByText('Можно выбрать не больше 3 окрасов')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('opens the breed picker without the any-breed option and selects a searched breed', async () => {
    const props = await renderStep();

    expect(screen.queryByText('Любая порода')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Порода'));

    expect(screen.getByLabelText('Назад')).toBeTruthy();
    expect(screen.queryByText('Любая порода')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Поиск породы'), 'мейн');
    await fireEvent.press(screen.getByLabelText('Мейн-кун'));

    expect(props.onChangeBreedId).toHaveBeenCalledWith(4);
    expect(screen.queryByLabelText('Назад')).toBeNull();
  });

  it('closes the breed picker from back without changing the breed', async () => {
    const props = await renderStep();

    await fireEvent.press(screen.getByLabelText('Порода'));
    await fireEvent.press(screen.getByLabelText('Назад'));

    expect(props.onChangeBreedId).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Поиск породы')).toBeNull();
  });

  it('shows field errors under each control', async () => {
    await renderStep({ error: { field: 'breed', message: 'Нет породы' } });
    expect(screen.getByText('Нет породы')).toBeTruthy();

    await renderStep({ error: { field: 'sex', message: 'Укажите пол' } });
    expect(screen.getByText('Укажите пол')).toBeTruthy();

    await renderStep({ error: { field: 'colors', message: 'Выберите хотя бы один окрас' } });
    expect(screen.getByText('Выберите хотя бы один окрас')).toBeTruthy();

    await renderStep({ error: { field: 'time', message: 'Время не может быть в будущем' } });
    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
  });

  it('reports layout offsets for every field', async () => {
    const onFieldLayout = jest.fn();
    await renderStep({ onFieldLayout });

    const fields = [
      ['required-field-breed', 'breed', 120],
      ['required-field-sex', 'sex', 210],
      ['required-field-colors', 'colors', 300],
      ['required-field-time', 'time', 480],
    ] as const;

    for (const [testID, field, y] of fields) {
      await fireEvent(screen.getByTestId(testID), 'layout', {
        nativeEvent: { layout: { x: 0, y, width: 350, height: 56 } },
      });
      expect(onFieldLayout).toHaveBeenCalledWith(field, y);
    }
  });

  it('disables the breed picker modal animation with Reduce Motion', async () => {
    setReducedMotionForTest(true);
    await renderStep();

    await fireEvent.press(screen.getByLabelText('Порода'));

    expect(screen.getByTestId('breed-picker-modal').props.animationType).toBe('none');
  });
});
