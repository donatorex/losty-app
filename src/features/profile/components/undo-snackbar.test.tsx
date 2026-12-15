import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { UndoSnackbar } from './undo-snackbar';

describe('UndoSnackbar', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the message and calls undo', async () => {
    const onUndo = jest.fn();

    await render(
      <UndoSnackbar
        message="Объявление удалено"
        onDismiss={() => {}}
        onUndo={onUndo}
        resetKey="p9"
        visible
      />,
    );

    expect(screen.getByText('Объявление удалено')).toBeTruthy();
    expect(screen.queryByText('10')).toBeNull();
    expect(screen.queryByText(/Можно отменить/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('Отменить удаление'));

    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('closes from the xmark button', async () => {
    const onDismiss = jest.fn();

    await render(
      <UndoSnackbar
        message="Объявление удалено"
        onDismiss={onDismiss}
        onUndo={() => {}}
        resetKey="p9"
        visible
      />,
    );

    await fireEvent.press(screen.getByLabelText('Закрыть уведомление'));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('expires after ten seconds', async () => {
    jest.useFakeTimers();
    const onDismiss = jest.fn();

    await render(
      <SafeAreaTestProvider>
        <UndoSnackbar
          message="Объявление удалено"
          onDismiss={onDismiss}
          onUndo={() => {}}
          resetKey="p9"
          visible
        />
      </SafeAreaTestProvider>,
    );

    act(() => {
      jest.advanceTimersByTime(10_000);
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
