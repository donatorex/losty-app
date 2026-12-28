import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import CreateFoundScreen from '@/features/create/found-route';
import { useMapUiStore } from '@/stores/map-ui';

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
      onGoToMap: (postId?: string) => void;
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
          { testID: 'found-map', onPress: () => props.onGoToMap('local-post-1') },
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
  useMapUiStore.setState({ selectedId: null, exitingId: null, focusPostId: null });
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

  it('focuses the published post on the map and goes to the profile', async () => {
    await render(<CreateFoundScreen />);

    await fireEvent.press(screen.getByTestId('found-map'));
    await fireEvent.press(screen.getByTestId('found-profile'));

    expect(replace).toHaveBeenNthCalledWith(1, '/');
    expect(replace).toHaveBeenNthCalledWith(2, '/profile');
    expect(useMapUiStore.getState().focusPostId).toBe('local-post-1');
  });
});
