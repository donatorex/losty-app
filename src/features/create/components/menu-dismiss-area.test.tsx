import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { useCreateMenuStore } from '@/stores/create-menu';
import { MenuDismissArea } from './menu-dismiss-area';

const anchor = { x: 170.5, y: 766, width: 52, height: 52 };

describe('MenuDismissArea', () => {
  beforeEach(() => {
    useCreateMenuStore.getState().reset();
  });

  it('closes an open create menu on touch start without blocking the child press', async () => {
    const onPress = jest.fn();
    useCreateMenuStore.getState().openMenu(anchor);

    await render(
      <MenuDismissArea>
        <Pressable accessibilityLabel="Подложка" onPress={onPress}>
          <Text>Подложка</Text>
        </Pressable>
      </MenuDismissArea>,
    );

    await fireEvent(screen.getByLabelText('Подложка'), 'touchStart');

    expect(useCreateMenuStore.getState().open).toBe(false);

    await fireEvent.press(screen.getByLabelText('Подложка'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('leaves child presses untouched when the menu is already closed', async () => {
    const onPress = jest.fn();

    await render(
      <MenuDismissArea>
        <Pressable accessibilityLabel="Подложка" onPress={onPress}>
          <Text>Подложка</Text>
        </Pressable>
      </MenuDismissArea>,
    );

    await fireEvent(screen.getByLabelText('Подложка'), 'touchStart');
    await fireEvent.press(screen.getByLabelText('Подложка'));

    expect(useCreateMenuStore.getState().open).toBe(false);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
