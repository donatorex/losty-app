import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors, palette } from '@/theme/tokens';

import { WizardHeader } from './wizard-header';

async function renderHeader(
  stepIndex: number,
  options: { title?: string; stepCount?: number } = {},
) {
  const onBack = jest.fn();
  const onClose = jest.fn();
  await render(
    <WizardHeader
      onBack={onBack}
      onClose={onClose}
      stepCount={options.stepCount ?? 7}
      stepIndex={stepIndex}
      title={options.title ?? 'Потерялся питомец'}
    />,
  );

  return { onBack, onClose };
}

function segmentColor(index: number) {
  return StyleSheet.flatten(
    screen.getByTestId(`wizard-progress-segment-${index}`, {
      includeHiddenElements: true,
    }).props.style,
  ).backgroundColor;
}

describe('WizardHeader', () => {
  it('shows the title, close on the left and a spacer on step 1', async () => {
    const { onBack, onClose } = await renderHeader(0);

    expect(screen.getByText('Потерялся питомец')).toBeTruthy();
    expect(screen.getByTestId('wizard-header-spacer')).toBeTruthy();
    expect(screen.queryByLabelText('Назад')).toBeNull();
    expect(screen.getByLabelText('Закрыть')).toBeTruthy();
    expect(screen.getByText('1 / 7')).toBeTruthy();
    expect(screen.getByTestId('wizard-progress-count')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Закрыть'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });

  it('fills segments through the current step with equal spacing', async () => {
    await renderHeader(0);

    expect(segmentColor(0)).toBe(colors.brand);
    expect(segmentColor(1)).toBe(palette.paper['200']);
    expect(segmentColor(6)).toBe(palette.paper['200']);
    expect(screen.queryByTestId(/^wizard-progress-gap-/)).toBeNull();
    expect(
      StyleSheet.flatten(
        screen.getByTestId('wizard-progress', { includeHiddenElements: true }).props.style,
      ).gap,
    ).toBe(4);
  });

  it('shows back and close on later steps and updates the progress', async () => {
    const { onBack, onClose } = await renderHeader(3);

    expect(screen.getByText('4 / 7')).toBeTruthy();
    expect(screen.queryByTestId('wizard-header-spacer')).toBeNull();
    expect(screen.getByLabelText('Назад')).toBeTruthy();
    expect(screen.getByLabelText('Закрыть')).toBeTruthy();

    for (let index = 0; index <= 3; index += 1) {
      expect(segmentColor(index)).toBe(colors.brand);
    }
    for (let index = 4; index <= 6; index += 1) {
      expect(segmentColor(index)).toBe(palette.paper['200']);
    }

    await fireEvent.press(screen.getByLabelText('Назад'));
    await fireEvent.press(screen.getByLabelText('Закрыть'));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fills all segments on the last step', async () => {
    await renderHeader(6);

    expect(screen.getByText('7 / 7')).toBeTruthy();
    for (let index = 0; index <= 6; index += 1) {
      expect(segmentColor(index)).toBe(colors.brand);
    }
  });

  it('supports a custom title and six-step progress for found', async () => {
    await renderHeader(2, { title: 'Нашёл питомца', stepCount: 6 });

    expect(screen.getByText('Нашёл питомца')).toBeTruthy();
    expect(screen.getByText('3 / 6')).toBeTruthy();
    expect(
      screen.getByTestId('wizard-progress-segment-5', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      screen.queryByTestId('wizard-progress-segment-6', { includeHiddenElements: true }),
    ).toBeNull();

    for (let index = 0; index <= 2; index += 1) {
      expect(segmentColor(index)).toBe(colors.brand);
    }
    for (let index = 3; index <= 5; index += 1) {
      expect(segmentColor(index)).toBe(palette.paper['200']);
    }
  });
});
