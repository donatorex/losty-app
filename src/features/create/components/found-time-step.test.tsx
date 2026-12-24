import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';

import { FoundTimeStep } from './found-time-step';

jest.mock('@react-native-community/datetimepicker', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const { View } = jest.requireActual('react-native') as typeof import('react-native');
  const MockDateTimePicker = (props: Record<string, unknown>) =>
    React.createElement(View, {
      testID: `mock-dtp-${String(props.mode)}`,
      ...(props as unknown as Record<string, never>),
    });

  return { __esModule: true, default: MockDateTimePicker };
});

const NOW = new Date(2026, 11, 22, 12, 0, 0, 0);
const EVENT_AT = new Date(2026, 11, 22, 9, 30, 0, 0).toISOString();

async function renderStep(overrides: { error?: string; highlighted?: boolean } = {}) {
  const onChange = jest.fn();

  await render(
    <SafeAreaTestProvider>
      <FoundTimeStep
        error={overrides.error}
        eventAt={EVENT_AT}
        highlighted={overrides.highlighted}
        now={NOW}
        onChange={onChange}
      />
    </SafeAreaTestProvider>,
  );

  return { onChange };
}

describe('FoundTimeStep', () => {
  it('renders the found time intro and stacked fields', async () => {
    await renderStep();

    expect(screen.getByText('Когда вы его видели?')).toBeTruthy();
    expect(screen.getByText('Укажите, когда вы видели животное последний раз')).toBeTruthy();
    expect(screen.getByText('Сегодня, 22 декабря')).toBeTruthy();
    expect(screen.getByText('09:30')).toBeTruthy();
    expect(screen.getByTestId('found-time-step')).toBeTruthy();
  });

  it('shows a field error and highlight state', async () => {
    await renderStep({ error: 'Время не может быть в будущем', highlighted: true });

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
  });
});
