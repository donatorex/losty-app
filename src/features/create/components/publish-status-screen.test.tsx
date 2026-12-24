import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaTestProvider } from '@/test/safe-area';
import { setReducedMotionForTest } from '@/test/reanimated-mock';

import { PublishStatusScreen } from './publish-status-screen';
import type { PublishStatusScreenProps } from './publish-status-screen';

async function renderScreen(overrides: Partial<PublishStatusScreenProps> = {}) {
  const props: PublishStatusScreenProps = {
    status: 'publishing',
    species: 'cat',
    onGoToMap: jest.fn(),
    onGoToProfile: jest.fn(),
    ...overrides,
  };

  await render(
    <SafeAreaTestProvider>
      <PublishStatusScreen {...props} />
    </SafeAreaTestProvider>,
  );

  return props;
}

beforeEach(() => {
  setReducedMotionForTest(false);
});

afterEach(() => {
  setReducedMotionForTest(false);
});

describe('PublishStatusScreen', () => {
  it('renders the publishing state with the face, rings slot and no actions', async () => {
    await renderScreen({ status: 'publishing', species: 'cat' });

    const root = screen.getByTestId('publish-publishing');

    expect(root.props.accessibilityLabel).toBe('Публикуем объявление');
    expect(root.props.accessibilityRole).toBe('progressbar');
    expect(root.props.accessibilityLiveRegion).toBe('polite');
    expect(screen.getByText('Публикуем объявление…')).toBeTruthy();
    expect(screen.getByTestId('publish-mark-slot')).toBeTruthy();
    expect(screen.getByTestId('publish-face-cat', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('publish-face-dog', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText('На карту')).toBeNull();
    expect(screen.queryByText('В профиль')).toBeNull();
    expect(screen.queryByTestId('publish-go-map')).toBeNull();
    expect(screen.queryByTestId('publish-go-profile')).toBeNull();
  });

  it('uses the dog face for a dog', async () => {
    await renderScreen({ status: 'publishing', species: 'dog' });

    expect(screen.getByTestId('publish-face-dog', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('publish-face-cat', { includeHiddenElements: true })).toBeNull();
  });

  it('falls back to the cat face when species is null', async () => {
    await renderScreen({ status: 'publishing', species: null });

    expect(screen.getByTestId('publish-face-cat', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('publish-face-dog', { includeHiddenElements: true })).toBeNull();
  });

  it('renders the success state with the approved copy and calls the actions', async () => {
    const props = await renderScreen({ status: 'success' });

    const root = screen.getByTestId('publish-success');

    expect(root.props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByRole('header', { name: 'Объявление опубликовано' })).toBeTruthy();
    expect(screen.getByText('Его уже видно на карте и в вашем профиле.')).toBeTruthy();
    expect(
      screen.getByTestId('publish-success-mark', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByTestId('publish-mark-slot')).toBeTruthy();
    expect(screen.queryByTestId('publish-face-cat', { includeHiddenElements: true })).toBeNull();

    const mapButton = screen.getByRole('button', { name: 'На карту' });
    const profileButton = screen.getByRole('button', { name: 'В профиль' });

    expect(mapButton).toBeTruthy();
    expect(profileButton).toBeTruthy();

    await fireEvent.press(mapButton);
    await fireEvent.press(profileButton);

    expect(props.onGoToMap).toHaveBeenCalledTimes(1);
    expect(props.onGoToProfile).toHaveBeenCalledTimes(1);
  });

  it('keeps the publishing state renderable with Reduce Motion', async () => {
    setReducedMotionForTest(true);

    await renderScreen({ status: 'publishing', species: 'dog' });

    expect(screen.getByText('Публикуем объявление…')).toBeTruthy();
    expect(screen.getByTestId('publish-face-dog', { includeHiddenElements: true })).toBeTruthy();
  });

  it('keeps success actions usable with Reduce Motion', async () => {
    setReducedMotionForTest(true);

    const props = await renderScreen({
      status: 'success',
      species: null,
      onGoToMap: jest.fn(),
      onGoToProfile: jest.fn(),
    });

    expect(screen.getByText('Объявление опубликовано')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('publish-go-map'));
    await fireEvent.press(screen.getByTestId('publish-go-profile'));

    expect(props.onGoToMap).toHaveBeenCalledTimes(1);
    expect(props.onGoToProfile).toHaveBeenCalledTimes(1);
  });
});
