import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import CreateFoundScreen from '@/features/create/found-route';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/features/create/found-wizard', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const RN = jest.requireActual('react-native') as typeof import('react-native');

  return {
    FoundWizard: (props: {
      onClose: () => void;
      onGoToMap: () => void;
      onGoToProfile: () => void;
    }) =>
      React.createElement(
        RN.View,
        null,
        React.createElement(
          RN.Pressable,
          { testID: 'found-close', onPress: props.onClose },
          React.createElement(RN.Text, null, 'close'),
        ),
        React.createElement(
          RN.Pressable,
          { testID: 'found-map', onPress: props.onGoToMap },
          React.createElement(RN.Text, null, 'map'),
        ),
        React.createElement(
          RN.Pressable,
          { testID: 'found-profile', onPress: props.onGoToProfile },
          React.createElement(RN.Text, null, 'profile'),
        ),
      ),
  };
});

const canGoBack = router.canGoBack as unknown as jest.Mock;
const back = router.back as unknown as jest.Mock;
const replace = router.replace as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('CreateFoundScreen', () => {
  it('closes back when possible, otherwise replaces to the map', async () => {
    canGoBack.mockReturnValue(true);
    await render(<CreateFoundScreen />);

    await fireEvent.press(screen.getByTestId('found-close'));

    expect(back).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();

    canGoBack.mockReturnValue(false);
    await fireEvent.press(screen.getByTestId('found-close'));

    expect(replace).toHaveBeenCalledWith('/');
  });

  it('replaces to the map and profile from the success screen', async () => {
    await render(<CreateFoundScreen />);

    await fireEvent.press(screen.getByTestId('found-map'));
    await fireEvent.press(screen.getByTestId('found-profile'));

    expect(replace).toHaveBeenNthCalledWith(1, '/');
    expect(replace).toHaveBeenNthCalledWith(2, '/profile');
  });
});
