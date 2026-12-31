import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ANIMAL_COLORS } from '@/features/posts/reference';
import { setReducedMotionForTest } from '@/test/reanimated-mock';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { FoundOptionalStep } from './found-optional-step';
import type { FoundOptionalStepProps } from './found-optional-step';

type RenderOverrides = Partial<FoundOptionalStepProps>;

async function renderStep(overrides: RenderOverrides = {}) {
  const props: FoundOptionalStepProps = {
    species: 'cat',
    breedId: null,
    sex: null,
    colorIds: [],
    marks: '',
    microchip: '',
    description: '',
    onChangeBreedId: jest.fn(),
    onToggleSex: jest.fn(),
    onToggleColor: jest.fn(),
    onChangeMarks: jest.fn(),
    onChangeMicrochip: jest.fn(),
    onChangeDescription: jest.fn(),
    ...overrides,
  };

  await render(
    <SafeAreaTestProvider>
      <FoundOptionalStep {...props} />
    </SafeAreaTestProvider>,
  );

  return props;
}

describe('FoundOptionalStep', () => {
  afterEach(() => {
    setReducedMotionForTest(false);
    jest.useRealTimers();
  });

  it('renders the found optional copy and all optional fields without reward', async () => {
    await renderStep({ marks: 'abc', description: 'desc' });

    expect(screen.getByText('Добавьте, что знаете')).toBeTruthy();
    expect(
      screen.getByText('Любая дополнительная информация поможет быстрее найти хозяина животного'),
    ).toBeTruthy();
    expect(screen.getByText('Порода')).toBeTruthy();
    expect(screen.getByText('Не знаю')).toBeTruthy();
    expect(screen.getByText('Пол')).toBeTruthy();
    expect(screen.getByText('Окрас')).toBeTruthy();
    expect(screen.getByText('до 3')).toBeTruthy();
    expect(screen.getByText('Особые приметы')).toBeTruthy();
    expect(screen.getByText('Микрочип')).toBeTruthy();
    expect(screen.getByText('Описание')).toBeTruthy();
    expect(screen.getByText('3/100')).toBeTruthy();
    expect(screen.getByText('4/500')).toBeTruthy();
    expect(screen.getByPlaceholderText('Ошейник, окрас лап, поведение')).toBeTruthy();
    expect(screen.getByPlaceholderText('Номер чипа')).toBeTruthy();
    expect(screen.getByPlaceholderText('Что важно знать о животном')).toBeTruthy();

    expect(screen.queryByText(/Вознаграждение/)).toBeNull();
    expect(screen.queryByText('Если знаете')).toBeNull();
    expect(screen.queryByText('Детали')).toBeNull();
    expect(screen.queryByText(/необязательно/i)).toBeNull();

    for (const color of ANIMAL_COLORS) {
      expect(screen.getByLabelText(color.name)).toBeTruthy();
    }
  });

  it('opens the breed picker with «Не указывать» and selects a breed or clears it', async () => {
    const props = await renderStep();

    await fireEvent.press(screen.getByLabelText('Порода'));

    expect(screen.getByTestId('found-breed-picker-modal')).toBeTruthy();
    expect(screen.getByLabelText('Не указывать')).toBeTruthy();
    expect(screen.queryByText('Любая порода')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Поиск породы'), 'мейн');
    await fireEvent.press(screen.getByLabelText('Мейн-кун'));

    expect(props.onChangeBreedId).toHaveBeenCalledWith(4);
    expect(screen.queryByTestId('found-breed-picker-modal')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Порода'));
    await fireEvent.press(screen.getByLabelText('Не указывать'));

    expect(props.onChangeBreedId).toHaveBeenLastCalledWith(null);
    expect(screen.queryByTestId('found-breed-picker-modal')).toBeNull();
  });

  it('shows the selected breed name or the «Не знаю» placeholder', async () => {
    await renderStep({ breedId: 4 });

    expect(screen.getByText('Мейн-кун')).toBeTruthy();
    expect(screen.queryByText('Не знаю')).toBeNull();
  });

  it('toggles sex and allows deselecting the selected value', async () => {
    const props = await renderStep({ sex: 'male' });

    expect(screen.getByLabelText('Мальчик').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByLabelText('Девочка').props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(screen.getByLabelText('Девочка'));
    expect(props.onToggleSex).toHaveBeenLastCalledWith('female');

    await fireEvent.press(screen.getByLabelText('Мальчик'));
    expect(props.onToggleSex).toHaveBeenLastCalledWith('male');
    expect(props.onToggleSex).toHaveBeenCalledTimes(2);
  });

  it('limits colors to three and shows the limit message on a fourth', async () => {
    jest.useFakeTimers();
    const props = await renderStep({ colorIds: [1, 2, 3] });

    await fireEvent.press(screen.getByLabelText('Голубой'));

    expect(props.onToggleColor).not.toHaveBeenCalled();
    expect(screen.getByText('Можно выбрать не больше 3 окрасов')).toBeTruthy();
    expect(screen.getByTestId('color-limit-message').props.accessibilityRole).toBe('alert');

    await act(() => {
      jest.advanceTimersByTime(1900);
    });

    expect(screen.queryByText('Можно выбрать не больше 3 окрасов')).toBeNull();
  });

  it('passes text changes through and keeps input limits', async () => {
    const props = await renderStep();

    await fireEvent.changeText(screen.getByLabelText('Особые приметы'), 'белое пятно');
    await fireEvent.changeText(screen.getByLabelText('Микрочип'), '1234567890');
    await fireEvent.changeText(screen.getByLabelText('Описание'), 'спокойный');

    expect(props.onChangeMarks).toHaveBeenCalledWith('белое пятно');
    expect(props.onChangeMicrochip).toHaveBeenCalledWith('1234567890');
    expect(props.onChangeDescription).toHaveBeenCalledWith('спокойный');

    expect(screen.getByLabelText('Особые приметы').props.maxLength).toBe(100);
    expect(screen.getByLabelText('Микрочип').props.maxLength).toBe(40);
    expect(screen.getByLabelText('Описание').props.maxLength).toBe(500);
  });

  it('shows counters at the limits', async () => {
    await renderStep({ marks: 'м'.repeat(100), description: 'о'.repeat(500) });

    expect(screen.getByTestId('found-optional-marks-counter').props.children).toBe('100/100');
    expect(screen.getByTestId('found-optional-description-counter').props.children).toBe('500/500');
  });

  it('disables the breed picker modal animation with Reduce Motion', async () => {
    setReducedMotionForTest(true);
    await renderStep();

    await fireEvent.press(screen.getByLabelText('Порода'));

    expect(screen.getByTestId('found-breed-picker-modal').props.animationType).toBe('none');
  });
});
