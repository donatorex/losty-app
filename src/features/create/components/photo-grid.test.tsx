import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { LostFormPhoto } from '@/features/create/lost-form';
import { SafeAreaTestProvider } from '@/test/safe-area';

import { PHOTO_GRID_Z, PhotoGrid } from './photo-grid';

function makePhoto(id: string): LostFormPhoto {
  return {
    id,
    uri: `file:///photo-${id}.jpg`,
    originalUri: `file:///photo-${id}.jpg`,
    cropRatio: 'original',
  };
}

type RenderOptions = {
  photos?: LostFormPhoto[];
  canAdd?: boolean;
  onAddPress?: () => void;
  onPhotoPress?: (index: number) => void;
  onReorderPhotos?: (from: number, to: number) => void;
};

async function renderGrid(options: RenderOptions = {}) {
  const onAddPress = options.onAddPress ?? jest.fn();
  const onPhotoPress = options.onPhotoPress ?? jest.fn();
  const onReorderPhotos = options.onReorderPhotos ?? jest.fn();

  await render(
    <SafeAreaTestProvider>
      <PhotoGrid
        canAdd={options.canAdd ?? true}
        onAddPress={onAddPress}
        onPhotoPress={onPhotoPress}
        onReorderPhotos={onReorderPhotos}
        photos={options.photos ?? [makePhoto('1'), makePhoto('2')]}
      />
    </SafeAreaTestProvider>,
  );

  return { onAddPress, onPhotoPress, onReorderPhotos };
}

describe('PhotoGrid', () => {
  it('renders the photo tiles, the main badge and the add tile', async () => {
    await renderGrid();

    expect(screen.getByTestId('photo-grid')).toBeTruthy();
    expect(screen.getByLabelText('Фото 1')).toBeTruthy();
    expect(screen.getByLabelText('Фото 2')).toBeTruthy();
    expect(screen.getAllByText('Главное')).toHaveLength(1);
    expect(screen.getByLabelText('Добавить фото')).toBeTruthy();
    expect(screen.getByText('Ещё')).toBeTruthy();
  });

  it('opens the viewer for a pressed tile and opens the add sheet from + Ещё', async () => {
    const onAddPress = jest.fn();
    const onPhotoPress = jest.fn();
    await renderGrid({ onAddPress, onPhotoPress });

    await fireEvent.press(screen.getByTestId('photo-tile-1'));
    expect(onPhotoPress).toHaveBeenCalledWith(1);

    await fireEvent.press(screen.getByTestId('photo-add-tile'));
    expect(onAddPress).toHaveBeenCalledTimes(1);
  });

  it('hides the add tile when all five photos are present', async () => {
    await renderGrid({
      photos: ['1', '2', '3', '4', '5'].map(makePhoto),
      canAdd: false,
    });

    expect(screen.queryByLabelText('Добавить фото')).toBeNull();
    expect(screen.getByLabelText('Фото 5')).toBeTruthy();
  });

  it('keeps the placeholder below tiles and the ghost above them', () => {
    expect(PHOTO_GRID_Z.placeholder).toBeLessThan(PHOTO_GRID_Z.tile);
    expect(PHOTO_GRID_Z.tile).toBeLessThan(PHOTO_GRID_Z.ghost);
  });

  it('renders a single photo without crashing', async () => {
    await renderGrid({ photos: [makePhoto('1')] });

    expect(screen.getByLabelText('Фото 1')).toBeTruthy();
    expect(screen.getAllByText('Главное')).toHaveLength(1);
    expect(screen.getByLabelText('Добавить фото')).toBeTruthy();
  });
});
