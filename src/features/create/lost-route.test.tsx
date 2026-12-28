import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useMapUiStore } from '@/stores/map-ui';

import CreateLostScreen from '@/features/create/lost-route';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/features/create/lost-wizard', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const RN = jest.requireActual('react-native') as typeof import('react-native');

  return {
    LostWizard: (props: {
      onClose: () => void;
      onGoToMap: (postId?: string) => void;
      onGoToProfile: () => void;
    }) =>
      React.createElement(
        RN.View,
        null,
        React.createElement(
          RN.Pressable,
          { testID: 'lost-close', onPress: props.onClose },
          React.createElement(RN.Text, null, 'close'),
        ),
        React.createElement(
          RN.Pressable,
          { testID: 'lost-map', onPress: () => props.onGoToMap('local-lost-1') },
          React.createElement(RN.Text, null, 'map'),
        ),
        React.createElement(
          RN.Pressable,
          { testID: 'lost-profile', onPress: props.onGoToProfile },
          React.createElement(RN.Text, null, 'profile'),
        ),
      ),
  };
});

const canGoBack = router.canGoBack as unknown as jest.Mock;
const replace = router.replace as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
});

describe('CreateLostScreen', () => {
  it('focuses the published post on the map and goes to the profile', async () => {
    await render(<CreateLostScreen />);

    await fireEvent.press(screen.getByTestId('lost-map'));
    await fireEvent.press(screen.getByTestId('lost-profile'));

    expect(replace).toHaveBeenNthCalledWith(1, '/');
    expect(replace).toHaveBeenNthCalledWith(2, '/profile');
    expect(useMapUiStore.getState().focusPostId).toBe('local-lost-1');
  });

  it('closes back when possible, otherwise replaces to the map', async () => {
    canGoBack.mockReturnValue(true);
    await render(<CreateLostScreen />);

    await fireEvent.press(screen.getByTestId('lost-close'));

    expect(router.back).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();

    canGoBack.mockReturnValue(false);
    await fireEvent.press(screen.getByTestId('lost-close'));

    expect(replace).toHaveBeenCalledWith('/');
  });
});
