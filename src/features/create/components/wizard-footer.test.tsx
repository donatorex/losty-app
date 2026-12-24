import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';

import { WizardFooter } from './wizard-footer';

async function renderFooter(props: { label: string; onPress: () => void; disabled?: boolean }) {
  await render(
    <SafeAreaTestProvider>
      <WizardFooter {...props} />
    </SafeAreaTestProvider>,
  );
}

describe('WizardFooter', () => {
  it('renders the primary label and calls onPress', async () => {
    const onPress = jest.fn();

    await renderFooter({ label: 'Далее', onPress });

    expect(screen.getByText('Далее')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('wizard-footer-button'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disables the primary button when requested', async () => {
    const onPress = jest.fn();

    await renderFooter({ label: 'Опубликовать', onPress, disabled: true });

    expect(screen.getByText('Опубликовать')).toBeTruthy();
    expect(screen.getByTestId('wizard-footer-button').props.accessibilityState).toEqual({
      disabled: true,
    });

    await fireEvent.press(screen.getByTestId('wizard-footer-button'));

    expect(onPress).not.toHaveBeenCalled();
  });
});
