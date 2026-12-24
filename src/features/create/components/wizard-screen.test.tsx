import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

import { SafeAreaTestProvider } from '@/test/safe-area';

import { WizardScreen } from './wizard-screen';

async function renderScreen(
  options: { footerAboveKeyboard?: boolean; centerContent?: boolean } = {},
) {
  const onBack = jest.fn();
  const onClose = jest.fn();
  const onFooterPress = jest.fn();
  const scrollRef = createRef<KeyboardAwareScrollViewRef>();

  await render(
    <SafeAreaTestProvider>
      <WizardScreen
        centerContent={options.centerContent}
        onBack={onBack}
        onClose={onClose}
        onFooterPress={onFooterPress}
        footerAboveKeyboard={options.footerAboveKeyboard}
        footerLabel="Далее"
        scrollRef={scrollRef}
        stepCount={7}
        stepIndex={1}
        title="Потерялся питомец"
      >
        <></>
      </WizardScreen>
    </SafeAreaTestProvider>,
  );

  return { onBack, onClose, onFooterPress, scrollRef };
}

describe('WizardScreen', () => {
  it('uses KeyboardAwareScrollView without dismissing the keyboard on scroll', async () => {
    await renderScreen();

    const scroll = screen.getByTestId('wizard-scroll');

    expect(scroll.props.keyboardDismissMode).toBe('none');
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(scroll.props.mode).toBe('insets');
    expect(scroll.props.bottomOffset).toBe(64);
  });

  it('keeps the footer mounted under the keyboard without a floating Готово button', async () => {
    await renderScreen();

    expect(screen.getByTestId('wizard-footer')).toBeTruthy();
    expect(screen.getByTestId('wizard-footer-layer')).toBeTruthy();
    expect(screen.getByText('Далее')).toBeTruthy();
    expect(screen.queryByTestId('wizard-keyboard-done-tab')).toBeNull();
    expect(screen.queryByLabelText('Готово')).toBeNull();
  });

  it('reserves scroll space for the absolute footer', async () => {
    await renderScreen();

    const contentStyle = StyleSheet.flatten(
      screen.getByTestId('wizard-scroll').props.contentContainerStyle,
    );

    expect(contentStyle.paddingBottom).toBeGreaterThanOrEqual(24 + 85);
  });

  it('renders the footer sticky above the keyboard for petName and adds its height to bottomOffset', async () => {
    await renderScreen({ footerAboveKeyboard: true });

    const scroll = screen.getByTestId('wizard-scroll');
    const contentStyle = StyleSheet.flatten(scroll.props.contentContainerStyle);
    const sticky = screen.getByTestId('wizard-footer-sticky');

    expect(scroll.props.bottomOffset).toBe(64 + 12 + 52 + 8 + 1);
    expect(contentStyle.paddingBottom).toBe(24);
    expect(screen.queryByTestId('wizard-footer-layer')).toBeNull();
    expect(sticky.props.offset).toEqual({ closed: 0, opened: 34 + 20 - 8 });
    expect(screen.getByTestId('wizard-footer')).toBeTruthy();
  });

  it('renders centered steps without a scroll view', async () => {
    await renderScreen({ centerContent: true, footerAboveKeyboard: true });

    const centered = screen.getByTestId('wizard-centered');

    expect(centered.props.behavior).toBe('padding');
    expect(centered.props.automaticOffset).toBe(true);
    expect(screen.getByTestId('wizard-centered-content')).toBeTruthy();
    expect(screen.queryByTestId('wizard-scroll')).toBeNull();
    expect(screen.getByTestId('wizard-footer-sticky')).toBeTruthy();
    expect(screen.getByTestId('wizard-footer')).toBeTruthy();
  });

  it('dismisses the keyboard when tapping an empty area on centered steps', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});

    try {
      await renderScreen({ centerContent: true });
      await fireEvent.press(screen.getByTestId('wizard-keyboard-dismiss'));

      expect(dismiss).toHaveBeenCalledTimes(1);
    } finally {
      dismiss.mockRestore();
    }
  });
});
