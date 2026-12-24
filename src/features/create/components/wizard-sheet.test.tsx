import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { Text } from 'react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { setReducedMotionForTest } from '@/test/reanimated-mock';

import { WizardSheet, shouldDismissWizardSheet } from './wizard-sheet';

async function renderSheet(props: Partial<ComponentProps<typeof WizardSheet>> = {}) {
  const onClose = jest.fn();

  const renderResult = await render(
    <SafeAreaTestProvider>
      <WizardSheet onClose={onClose} testID="test-sheet" visible {...props}>
        <Text>Содержимое шита</Text>
      </WizardSheet>
    </SafeAreaTestProvider>,
  );

  return { onClose, renderResult };
}

describe('shouldDismissWizardSheet', () => {
  it('dismisses on a downward drag past the distance threshold', () => {
    expect(shouldDismissWizardSheet(0, 0)).toBe(false);
    expect(shouldDismissWizardSheet(100, 0)).toBe(false);
    expect(shouldDismissWizardSheet(101, 0)).toBe(true);
    expect(shouldDismissWizardSheet(150, 200)).toBe(true);
  });

  it('dismisses on a downward fling past the velocity threshold', () => {
    expect(shouldDismissWizardSheet(0, 800)).toBe(false);
    expect(shouldDismissWizardSheet(0, 801)).toBe(true);
    expect(shouldDismissWizardSheet(10, 900)).toBe(true);
  });

  it('does not dismiss on upward drags, even with high velocity', () => {
    expect(shouldDismissWizardSheet(-120, 0)).toBe(false);
    expect(shouldDismissWizardSheet(-20, -1200)).toBe(false);
    expect(shouldDismissWizardSheet(40, -1600)).toBe(false);
  });
});

describe('WizardSheet', () => {
  afterEach(() => {
    setReducedMotionForTest(false);
  });

  it('renders content without a title or close button and exposes modal accessibility', async () => {
    await renderSheet();

    expect(screen.getByText('Содержимое шита')).toBeTruthy();
    expect(screen.queryByLabelText('Закрыть')).toBeNull();
    expect(screen.queryByText('Закрыть')).toBeNull();
    expect(screen.queryByRole('header')).toBeNull();

    const sheet = screen.getByTestId('test-sheet');

    expect(sheet.props.accessibilityViewIsModal).toBe(true);
  });

  it('calls onClose from the backdrop, accessibility escape and request close', async () => {
    const { onClose } = await renderSheet();

    await fireEvent.press(
      screen.getByTestId('test-sheet-backdrop', { includeHiddenElements: true }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);

    const sheet = screen.getByTestId('test-sheet');
    sheet.props.onAccessibilityEscape();
    expect(onClose).toHaveBeenCalledTimes(2);

    const modal = screen.getByTestId('test-sheet-modal');
    modal.props.onRequestClose();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('keeps the backdrop non-accessible', async () => {
    await renderSheet();

    expect(
      screen.getByTestId('test-sheet-backdrop', { includeHiddenElements: true }).props.accessible,
    ).toBe(false);
  });

  it('renders nothing while hidden', async () => {
    await renderSheet({ visible: false });

    expect(screen.queryByText('Содержимое шита')).toBeNull();
    expect(screen.queryByTestId('test-sheet')).toBeNull();
  });

  it('calls onHidden once after closing but not on the initial mount', async () => {
    const onHidden = jest.fn();
    const renderResult = await render(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );

    expect(onHidden).not.toHaveBeenCalled();

    await renderResult.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible={false}>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );

    await waitFor(() => expect(onHidden).toHaveBeenCalledTimes(1));

    await renderResult.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible={false}>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );

    expect(onHidden).toHaveBeenCalledTimes(1);
  });

  it('calls onHidden with reduced motion and does not call it when never opened', async () => {
    setReducedMotionForTest(true);
    const onHidden = jest.fn();

    const hidden = await render(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible={false}>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );

    expect(onHidden).not.toHaveBeenCalled();

    await hidden.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );
    await hidden.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} onHidden={onHidden} testID="test-sheet" visible={false}>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );

    await waitFor(() => expect(onHidden).toHaveBeenCalledTimes(1));
  });

  it('opens and closes with reduced motion', async () => {
    setReducedMotionForTest(true);
    const { renderResult } = await renderSheet({ visible: false });

    expect(screen.queryByText('Содержимое шита')).toBeNull();

    await renderResult.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} testID="test-sheet" visible>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );
    expect(screen.getByText('Содержимое шита')).toBeTruthy();

    await renderResult.rerender(
      <SafeAreaTestProvider>
        <WizardSheet onClose={() => {}} testID="test-sheet" visible={false}>
          <Text>Содержимое шита</Text>
        </WizardSheet>
      </SafeAreaTestProvider>,
    );
    expect(screen.queryByText('Содержимое шита')).toBeNull();
  });
});
