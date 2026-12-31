import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { OptionalStep } from './optional-step';
import type { OptionalStepProps } from './optional-step';

async function renderStep(overrides: Partial<OptionalStepProps> = {}) {
  const props: OptionalStepProps = {
    marks: '',
    description: '',
    microchip: '',
    reward: '',
    onChangeMarks: jest.fn(),
    onChangeDescription: jest.fn(),
    onChangeMicrochip: jest.fn(),
    onChangeReward: jest.fn(),
    ...overrides,
  };

  await render(<OptionalStep {...props} />);

  return { props };
}

describe('OptionalStep', () => {
  it('renders the heading and all optional fields with their copy', async () => {
    await renderStep();

    expect(screen.getByText('Добавьте детали')).toBeTruthy();
    expect(screen.getByText('Укажите опциональные данные или оставьте поля пустыми')).toBeTruthy();

    expect(screen.getByText('Особые приметы')).toBeTruthy();
    expect(screen.getByText('Описание')).toBeTruthy();
    expect(screen.getByText('Микрочип')).toBeTruthy();
    expect(screen.getByText('Вознаграждение (по желанию)')).toBeTruthy();
    expect(screen.getByText('₸')).toBeTruthy();

    expect(screen.getByLabelText('Особые приметы').props.placeholder).toBe(
      'Ошейник, необычный окрас, шрамы',
    );
    expect(screen.getByLabelText('Описание').props.placeholder).toBe('Что важно знать о питомце');
    expect(screen.getByLabelText('Микрочип').props.placeholder).toBe('Номер чипа');
    expect(screen.getByLabelText('Вознаграждение (по желанию)').props.placeholder).toBe(
      'Например, 50 000',
    );
  });

  it('keeps the limits and input modes from the spec', async () => {
    await renderStep();

    const marks = screen.getByLabelText('Особые приметы');
    const description = screen.getByLabelText('Описание');
    const microchip = screen.getByLabelText('Микрочип');
    const reward = screen.getByLabelText('Вознаграждение (по желанию)');

    expect(marks.props.multiline).toBe(true);
    expect(marks.props.maxLength).toBe(100);
    expect(description.props.multiline).toBe(true);
    expect(description.props.maxLength).toBe(500);
    expect(microchip.props.maxLength).toBe(40);
    expect(microchip.props.keyboardType).toBe('number-pad');
    expect(reward.props.maxLength).toBe(11);
    expect(reward.props.keyboardType).toBe('number-pad');
    expect(marks.props.rejectResponderTermination).toBe(false);
    expect(description.props.rejectResponderTermination).toBe(false);
    expect(microchip.props.rejectResponderTermination).toBe(false);
    expect(reward.props.rejectResponderTermination).toBe(false);
  });

  it('shows character counters for marks and description', async () => {
    await renderStep({
      marks: 'Белый носок',
      description: 'Очень ласковая',
    });

    expect(screen.getByTestId('optional-marks-counter').props.children).toBe('11/100');
    expect(screen.getByTestId('optional-description-counter').props.children).toBe('14/500');
  });

  it('shows zero counters for empty fields and formats reward in groups', async () => {
    await renderStep({ reward: '123456789' });

    expect(screen.getByTestId('optional-marks-counter').props.children).toBe('0/100');
    expect(screen.getByTestId('optional-description-counter').props.children).toBe('0/500');
    expect(screen.getByLabelText('Вознаграждение (по желанию)').props.value).toBe('123 456 789');
  });

  it('shows counters at the limits', async () => {
    await renderStep({
      marks: 'м'.repeat(100),
      description: 'о'.repeat(500),
    });

    expect(screen.getByTestId('optional-marks-counter').props.children).toBe('100/100');
    expect(screen.getByTestId('optional-description-counter').props.children).toBe('500/500');
  });

  it('renders empty values', async () => {
    await renderStep();

    expect(screen.getByLabelText('Особые приметы').props.value).toBe('');
    expect(screen.getByLabelText('Описание').props.value).toBe('');
    expect(screen.getByLabelText('Микрочип').props.value).toBe('');
    expect(screen.getByLabelText('Вознаграждение (по желанию)').props.value).toBe('');
  });

  it('routes every field change to its callback', async () => {
    const { props } = await renderStep();

    await fireEvent.changeText(screen.getByLabelText('Особые приметы'), 'Белый носок');
    await fireEvent.changeText(screen.getByLabelText('Описание'), 'Очень ласковая');
    await fireEvent.changeText(screen.getByLabelText('Микрочип'), '6430987654321');
    await fireEvent.changeText(screen.getByLabelText('Вознаграждение (по желанию)'), '50000');

    expect(props.onChangeMarks).toHaveBeenCalledWith('Белый носок');
    expect(props.onChangeDescription).toHaveBeenCalledWith('Очень ласковая');
    expect(props.onChangeMicrochip).toHaveBeenCalledWith('6430987654321');
    expect(props.onChangeReward).toHaveBeenCalledWith('50000');
  });

  it('shows the saved values', async () => {
    await renderStep({
      marks: 'Тонкий ошейник',
      description: 'Отзывается на имя',
      microchip: '643000000000000',
      reward: '50000',
    });

    expect(screen.getByLabelText('Особые приметы').props.value).toBe('Тонкий ошейник');
    expect(screen.getByLabelText('Описание').props.value).toBe('Отзывается на имя');
    expect(screen.getByLabelText('Микрочип').props.value).toBe('643000000000000');
    expect(screen.getByLabelText('Вознаграждение (по желанию)').props.value).toBe('50 000');
  });
});
