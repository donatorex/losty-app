import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors } from '@/theme/tokens';

import { DateTimeField } from './date-time-field';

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

const NOW = new Date(2026, 11, 22, 20, 0, 0, 0);
const EVENT_AT = new Date(2026, 11, 22, 14, 5, 0, 0).toISOString();

type FieldProps = {
  eventAt?: string;
  variant?: 'compact' | 'stacked';
  error?: string;
  highlighted?: boolean;
  onFieldLayout?: (field: 'time', y: number) => void;
  now?: Date;
  onChange?: (iso: string) => void;
};

async function renderField(overrides: FieldProps = {}) {
  const onChange = overrides.onChange ?? jest.fn();

  await render(
    <SafeAreaTestProvider>
      <DateTimeField
        error={overrides.error}
        eventAt={overrides.eventAt ?? EVENT_AT}
        highlighted={overrides.highlighted}
        now={overrides.now ?? NOW}
        onChange={onChange}
        onFieldLayout={overrides.onFieldLayout}
        variant={overrides.variant}
      />
    </SafeAreaTestProvider>,
  );

  return { onChange };
}

describe('DateTimeField', () => {
  it('renders formatted local date and time', async () => {
    await renderField();

    expect(screen.getByText('22.12.2026')).toBeTruthy();
    expect(screen.getByText('14:05')).toBeTruthy();
    expect(screen.getByLabelText('Дата')).toBeTruthy();
    expect(screen.getByLabelText('Время')).toBeTruthy();
  });

  it('renders the stacked variant with a human date label and time', async () => {
    await renderField({ variant: 'stacked' });

    expect(screen.getByText('Сегодня, 22 декабря')).toBeTruthy();
    expect(screen.getByText('14:05')).toBeTruthy();
    expect(screen.getByLabelText('Дата')).toBeTruthy();
    expect(screen.getByLabelText('Время')).toBeTruthy();
  });

  it('reports its layout position and shows the field error', async () => {
    const onFieldLayout = jest.fn();
    await renderField({ error: 'Время не может быть в будущем', onFieldLayout });

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();

    await fireEvent(screen.getByTestId('date-time-field'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 321, width: 350, height: 56 } },
    });

    expect(onFieldLayout).toHaveBeenCalledWith('time', 321);

    const dateButton = screen.getByTestId('date-time-date');
    const style = StyleSheet.flatten(dateButton.props.style);

    expect(style.borderColor).toBe(colors.danger);
  });

  it('opens the date sheet and applies the chosen date keeping the time', async () => {
    const onChange = jest.fn();
    await renderField({ onChange });

    await fireEvent.press(screen.getByLabelText('Дата'));

    const picker = screen.getByTestId('mock-dtp-date');

    expect(picker.props.display).toBe('inline');
    expect(screen.queryByTestId('mock-dtp-time')).toBeNull();

    await fireEvent(picker, 'valueChange', {}, new Date(2026, 11, 20, 0, 0, 0, 0));
    await fireEvent.press(screen.getByTestId('date-picker-done'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 20, 14, 5, 0, 0).toISOString());
    expect(screen.queryByTestId('mock-dtp-date')).toBeNull();
  });

  it('closes the date sheet from the backdrop without changing the value', async () => {
    const onChange = jest.fn();
    await renderField({ onChange });

    await fireEvent.press(screen.getByLabelText('Дата'));
    await fireEvent.press(
      screen.getByTestId('date-picker-sheet-backdrop', { includeHiddenElements: true }),
    );

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByTestId('mock-dtp-date')).toBeNull();
  });

  it('opens the time sheet and applies the chosen time', async () => {
    const onChange = jest.fn();
    await renderField({ onChange });

    await fireEvent.press(screen.getByLabelText('Время'));

    const picker = screen.getByTestId('mock-dtp-time');

    expect(picker.props.display).toBe('spinner');
    expect(screen.queryByTestId('mock-dtp-date')).toBeNull();

    await fireEvent(picker, 'change', { type: 'set' }, new Date(2026, 11, 22, 11, 30, 0, 0));
    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 22, 11, 30, 0, 0).toISOString());
    expect(screen.queryByTestId('mock-dtp-time')).toBeNull();
  });

  it('shows the future time error in the sheet and does not apply it', async () => {
    const onChange = jest.fn();
    const now = new Date(2026, 11, 22, 12, 0, 0, 0);
    await renderField({
      eventAt: new Date(2026, 11, 22, 10, 0, 0, 0).toISOString(),
      now,
      onChange,
    });

    await fireEvent.press(screen.getByLabelText('Время'));
    await fireEvent(
      screen.getByTestId('mock-dtp-time'),
      'valueChange',
      {},
      new Date(2026, 11, 22, 12, 30, 0, 0),
    );
    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('mock-dtp-time')).toBeTruthy();

    await fireEvent(
      screen.getByTestId('mock-dtp-time'),
      'valueChange',
      {},
      new Date(2026, 11, 22, 11, 30, 0, 0),
    );
    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 22, 11, 30, 0, 0).toISOString());
  });
});
