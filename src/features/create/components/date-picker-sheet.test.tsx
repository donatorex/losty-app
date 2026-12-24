import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { colors } from '@/theme/tokens';

import { DatePickerSheet } from './date-picker-sheet';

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

const NOW = new Date(2026, 11, 22, 12, 30, 0, 0);
const EVENT_AT = new Date(2026, 11, 22, 9, 15, 0, 0).toISOString();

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
      <DatePickerSheet
        eventAt={overrides.eventAt ?? EVENT_AT}
        now={overrides.now ?? NOW}
        onApply={onApply}
        onClose={onClose}
        visible={overrides.visible ?? true}
      />
    </SafeAreaTestProvider>,
  );

  return { onApply, onClose };
}

describe('DatePickerSheet', () => {
  it('renders an inline Russian calendar up to today without title or close button', async () => {
    await renderSheet();

    const picker = screen.getByTestId('mock-dtp-date');

    expect(picker.props.mode).toBe('date');
    expect(picker.props.display).toBe('inline');
    expect(picker.props.locale).toBe('ru-RU');
    expect(picker.props.themeVariant).toBe('light');
    expect(picker.props.accentColor).toBe(colors.brand);
    expect(picker.props.maximumDate).toBe(NOW);
    expect(picker.props.value).toEqual(new Date(2026, 11, 22));

    expect(screen.getByText('Готово')).toBeTruthy();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
    expect(screen.queryByText('Закрыть')).toBeNull();
  });

  it('applies the selected date and keeps the event time', async () => {
    const onApply = jest.fn();
    await renderSheet({ onApply });

    await fireEvent(screen.getByTestId('mock-dtp-date'), 'valueChange', {}, new Date(2026, 11, 20));
    await fireEvent.press(screen.getByTestId('date-picker-done'));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(new Date(2026, 11, 20, 9, 15, 0, 0).toISOString());
  });

  it('clamps a future selection to now', async () => {
    const onApply = jest.fn();
    await renderSheet({ onApply });

    await fireEvent(screen.getByTestId('mock-dtp-date'), 'valueChange', {}, new Date(2026, 11, 23));
    await fireEvent.press(screen.getByTestId('date-picker-done'));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(new Date(2026, 11, 22, 12, 30, 0, 0).toISOString());
  });

  it('closes without applying from the backdrop', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    await renderSheet({ onApply, onClose });

    await fireEvent.press(
      screen.getByTestId('date-picker-sheet-backdrop', { includeHiddenElements: true }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
