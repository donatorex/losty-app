import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Directory, Paths } from 'expo-file-system';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useMapSettingsStore } from '@/stores/map-settings';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { SettingsScreen } from './settings-screen';

function resetSettingsFiles() {
  const root = new Directory(Paths.document, 'losty');
  if (root.exists) root.delete();
}

async function renderSettings() {
  const onBack = jest.fn();
  await render(
    <SafeAreaTestProvider>
      <SettingsScreen onBack={onBack} />
    </SafeAreaTestProvider>,
  );
  return { onBack };
}

function switchRow() {
  return screen.getByTestId('mountains-up-row');
}

function switchControl() {
  return screen.getByTestId('mountains-up-switch', { includeHiddenElements: true });
}

describe('SettingsScreen', () => {
  beforeEach(() => {
    resetSettingsFiles();
    useMapSettingsStore.getState().reset();
  });

  afterEach(() => {
    resetSettingsFiles();
  });

  it('shows only the Map section, the mountains-up row and its switch', async () => {
    await renderSettings();

    expect(screen.getByText('Настройки').props.accessibilityRole).toBe('header');
    expect(screen.getByText('Настройки').props.maxFontSizeMultiplier).toBe(1.4);
    expect(screen.getByText('Карта').props.maxFontSizeMultiplier).toBe(1.4);
    expect(screen.getByText('Горы сверху').props.maxFontSizeMultiplier).toBe(1.4);
    expect(screen.getByText('Карта')).toBeTruthy();
    expect(screen.getByText('Горы сверху')).toBeTruthy();
    expect(screen.queryByText('Скоро появится')).toBeNull();
    expect(screen.queryByText('Юг сверху — как привыкли в Алматы')).toBeNull();
    expect(screen.queryByText(/Компас возвращает/)).toBeNull();
  });

  it('renders an off switch by default and toggles the map orientation', async () => {
    await renderSettings();

    expect(switchRow().props.accessibilityRole).toBe('switch');
    expect(switchRow().props.accessibilityLabel).toBe('Горы сверху');
    expect(switchRow().props.accessibilityState).toEqual({ checked: false });
    expect(switchControl().props.value).toBe(false);

    await fireEvent.press(switchRow());

    expect(useMapSettingsStore.getState().orientation).toBe('mountains');
    expect(screen.getByTestId('mountains-up-row').props.accessibilityState).toEqual({
      checked: true,
    });
    expect(switchControl().props.value).toBe(true);

    await fireEvent.press(screen.getByTestId('mountains-up-row'));

    expect(useMapSettingsStore.getState().orientation).toBe('north');
    expect(screen.getByTestId('mountains-up-row').props.accessibilityState).toEqual({
      checked: false,
    });
  });

  it('reflects the persisted orientation on mount', async () => {
    useMapSettingsStore.setState({ orientation: 'mountains', hydrated: true });

    await renderSettings();

    expect(switchRow().props.accessibilityState).toEqual({ checked: true });
    expect(switchControl().props.value).toBe(true);
  });

  it('calls onBack from the back button', async () => {
    const { onBack } = await renderSettings();

    const back = screen.getByLabelText('Назад');
    expect(back.props.accessibilityRole).toBe('button');

    await fireEvent.press(back);

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
