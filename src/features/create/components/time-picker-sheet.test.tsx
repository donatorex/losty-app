import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors } from '@/theme/tokens';

import { TimePickerSheet } from './time-picker-sheet';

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
const PAST_EVENT_AT = new Date(2026, 11, 20, 10, 0, 0, 0).toISOString();
const TODAY_EVENT_AT = new Date(2026, 11, 22, 10, 0, 0, 0).toISOString();

type SheetProps = {
  visible?: boolean;
  eventAt?: string;
  now?: Date;
  onApply?: (iso: string) => void;
  onClose?: () => void;
};

async function renderSheet(overrides: SheetProps = {}) {
  const onApply = overrides.onApply ?? jest.fn();
  const onClose = overrides.onClose ?? jest.fn();

  await render(
    <SafeAreaTestProvider>
      <TimePickerSheet
        eventAt={overrides.eventAt ?? PAST_EVENT_AT}
        now={overrides.now ?? NOW}
        onApply={onApply}
        onClose={onClose}
        visible={overrides.visible ?? true}
      />
    </SafeAreaTestProvider>,
  );

  return { onApply, onClose };
}

describe('TimePickerSheet', () => {
  it('renders a spinner time picker without title or close button', async () => {
    await renderSheet();

    const picker = screen.getByTestId('mock-dtp-time');

    expect(picker.props.mode).toBe('time');
    expect(picker.props.display).toBe('spinner');
    expect(picker.props.locale).toBe('ru-RU');
    expect(picker.props.themeVariant).toBe('light');
    expect(picker.props.accentColor).toBe(colors.brand);
    expect(picker.props.value).toEqual(new Date(2026, 11, 20, 10, 0, 0, 0));

    expect(screen.getByText('Готово')).toBeTruthy();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
    expect(screen.queryByText('Закрыть')).toBeNull();
  });

  it('applies the selected time keeping the event date', async () => {
    const onApply = jest.fn();
    await renderSheet({ onApply });

    await fireEvent(
      screen.getByTestId('mock-dtp-time'),
      'valueChange',
      {},
      new Date(2026, 11, 20, 11, 30, 0, 0),
    );
    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(new Date(2026, 11, 20, 11, 30, 0, 0).toISOString());
  });

  it('blocks future time for today and clears the error on a valid pick', async () => {
    const onApply = jest.fn();
    await renderSheet({ eventAt: TODAY_EVENT_AT, onApply });

    await fireEvent(
      screen.getByTestId('mock-dtp-time'),
      'valueChange',
      {},
      new Date(2026, 11, 22, 12, 30, 0, 0),
    );
    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(screen.getByText('Время не может быть в будущем')).toBeTruthy();
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByTestId('mock-dtp-time')).toBeTruthy();

    await fireEvent(
      screen.getByTestId('mock-dtp-time'),
      'valueChange',
      {},
      new Date(2026, 11, 22, 11, 30, 0, 0),
    );

    expect(screen.queryByText('Время не может быть в будущем')).toBeNull();

    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(onApply).toHaveBeenCalledWith(new Date(2026, 11, 22, 11, 30, 0, 0).toISOString());
  });

  it('falls back to now for an invalid event time', async () => {
    const onApply = jest.fn();
    await renderSheet({ eventAt: 'not-a-date', onApply });

    expect(screen.getByTestId('mock-dtp-time').props.value).toEqual(
      new Date(2026, 11, 22, 12, 0, 0, 0),
    );

    await fireEvent.press(screen.getByTestId('time-picker-done'));

    expect(onApply).toHaveBeenCalledWith(new Date(2026, 11, 22, 12, 0, 0, 0).toISOString());
  });

  it('closes without applying from the backdrop', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    await renderSheet({ onApply, onClose });

    await fireEvent.press(
      screen.getByTestId('time-picker-sheet-backdrop', { includeHiddenElements: true }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
