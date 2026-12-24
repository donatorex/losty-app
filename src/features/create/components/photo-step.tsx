import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { MAX_PHOTOS } from '@/features/create/form-model';
import type { CreateFormPhoto } from '@/features/create/form-model';
import { PhotoViewerContent } from '@/features/posts/components/photo-viewer';
import { colors, palette, radii } from '@/theme/tokens';

import { CropEditorContent } from './crop-editor';
import type { CropEditorPatch } from './crop-editor';
import { FieldError } from './field-error';
import { PhotoAddSheet } from './photo-add-sheet';
import { PhotoGrid } from './photo-grid';
import { WizardStepIntro } from './wizard-screen';

const NOTICE_DURATION_MS = 1900;
const LIMIT_NOTICE = 'Можно добавить не больше 5 фото';
const CAMERA_PERMISSION_NOTICE = 'Разрешите доступ к камере в настройках';
const GALLERY_PERMISSION_NOTICE = 'Разрешите доступ к фото в настройках';
const PICKER_ERROR_NOTICE = 'Не удалось добавить фото. Попробуйте ещё раз.';
const VIEWER_TITLE = 'Фото питомца';

type PickerAction = 'camera' | 'gallery';

type MediaState = {
  mode: 'viewer' | 'crop';
  index: number;
};

let photoSequence = 0;

function createPhoto(asset: ImagePicker.ImagePickerAsset): CreateFormPhoto {
  photoSequence += 1;

  return {
    id: `photo-${Date.now()}-${photoSequence}`,
    uri: asset.uri,
    originalUri: asset.uri,
    cropRatio: 'original',
  };
}

function isImageAsset(asset: ImagePicker.ImagePickerAsset): boolean {
  if (asset.type === 'video' || asset.type === 'pairedVideo') return false;
  if (asset.mimeType && !asset.mimeType.startsWith('image/')) return false;

  return Boolean(asset.uri);
}

export type PhotoUpdatePatch = {
  uri?: string;
  originalUri?: string;
  cropRatio?: CreateFormPhoto['cropRatio'];
};

export type PhotoStepProps = {
  photos: CreateFormPhoto[];
  error?: string;
  highlighted?: boolean;
  onAddPhotos: (photos: CreateFormPhoto[]) => void;
  onRemovePhoto: (id: string) => void;
  onUpdatePhoto: (id: string, patch: PhotoUpdatePatch) => void;
  onReorderPhotos: (from: number, to: number) => void;
  onFieldLayout?: (field: 'photos', y: number) => void;
};

export function PhotoStep({
  photos,
  error,
  highlighted = false,
  onAddPhotos,
  onRemovePhoto,
  onUpdatePhoto,
  onReorderPhotos,
  onFieldLayout,
}: PhotoStepProps) {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<PickerAction | null>(null);
  const [media, setMedia] = useState<MediaState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pickerRunningRef = useRef(false);
  const cropCancelRef = useRef<(() => void) | null>(null);

  const isEmpty = photos.length === 0;
  const activeMedia = media !== null && photos[media.index] ? media : null;
  const mediaPhoto = activeMedia ? photos[activeMedia.index] : undefined;

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (media !== null && !photos[media.index]) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMedia(null);
    }
  }, [media, photos]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      noticeTimerRef.current = null;
      setNotice(null);
    }, NOTICE_DURATION_MS);
  }, []);

  const openAddSheet = useCallback(() => {
    if (media !== null) return;
    if (photos.length >= MAX_PHOTOS) {
      showNotice(LIMIT_NOTICE);
      return;
    }
    setSheetVisible(true);
  }, [media, photos.length, showNotice]);

  const closeSheet = useCallback(() => {
    setSheetVisible(false);
  }, []);

  const runPicker = useCallback(
    async (action: PickerAction) => {
      if (pickerRunningRef.current) return;
      pickerRunningRef.current = true;

      try {
        const remaining = MAX_PHOTOS - photos.length;
        if (remaining <= 0) {
          showNotice(LIMIT_NOTICE);
          return;
        }

        if (action === 'camera') {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            showNotice(CAMERA_PERMISSION_NOTICE);
            return;
          }

          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 1,
          });
          if (result.canceled) return;

          const asset = result.assets.find(isImageAsset);
          if (!asset) return;

          onAddPhotos([createPhoto(asset)].slice(0, remaining));
          return;
        }

        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          showNotice(GALLERY_PERMISSION_NOTICE);
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: remaining,
          quality: 1,
        });
        if (result.canceled) return;

        const assets = (result.assets ?? []).filter(isImageAsset);
        if (!assets.length) return;

        if (assets.length > remaining) {
          showNotice(LIMIT_NOTICE);
        }

        const accepted = assets.slice(0, remaining).map(createPhoto);
        if (accepted.length > 0) {
          onAddPhotos(accepted);
        }
      } catch {
        showNotice(PICKER_ERROR_NOTICE);
      } finally {
        pickerRunningRef.current = false;
      }
    },
    [onAddPhotos, photos.length, showNotice],
  );

  const handleSheetHidden = useCallback(() => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;
    void runPicker(action);
  }, [pendingAction, runPicker]);

  const handleTakePhoto = useCallback(() => {
    setPendingAction('camera');
    setSheetVisible(false);
  }, []);

  const handlePickGallery = useCallback(() => {
    setPendingAction('gallery');
    setSheetVisible(false);
  }, []);

  const handlePhotoPress = useCallback((index: number) => {
    setSheetVisible(false);
    setMedia({ mode: 'viewer', index });
  }, []);

  const closeMedia = useCallback(() => {
    setMedia(null);
  }, []);

  const handleViewerCrop = useCallback((index: number) => {
    setMedia({ mode: 'crop', index });
  }, []);

  const handleCropCancel = useCallback(() => {
    setMedia((current) =>
      current && current.mode === 'crop' ? { mode: 'viewer', index: current.index } : current,
    );
  }, []);

  const handleCropApply = useCallback(
    (patch: CropEditorPatch) => {
      if (!media || media.mode !== 'crop') return;
      const target = photos[media.index];
      if (target) {
        onUpdatePhoto(target.id, { uri: patch.uri, cropRatio: patch.cropRatio });
      }
      setMedia({ mode: 'viewer', index: media.index });
    },
    [media, onUpdatePhoto, photos],
  );

  const handleViewerDelete = useCallback(
    (index: number) => {
      const target = photos[index];
      if (!target) return;

      onRemovePhoto(target.id);
      const remaining = photos.length - 1;
      if (remaining <= 0) {
        setMedia(null);
        return;
      }
      setMedia({ mode: 'viewer', index: Math.min(index, remaining - 1) });
    },
    [onRemovePhoto, photos],
  );

  const handleMediaRequestClose = useCallback(() => {
    if (activeMedia?.mode === 'crop') {
      const cancel = cropCancelRef.current;
      if (cancel) cancel();
      else handleCropCancel();
      return;
    }
    setMedia(null);
  }, [activeMedia, handleCropCancel]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onFieldLayout?.('photos', event.nativeEvent.layout.y);
    },
    [onFieldLayout],
  );

  const uploadBorderColor = error ? colors.danger : highlighted ? colors.brand : colors.border;
  const subtitle = isEmpty
    ? 'Первое станет главным в карточке.'
    : 'По необходимости, измените порядок, отредактируйте или удалите фотографии';

  return (
    <View onLayout={handleLayout} style={styles.root} testID="photo-step">
      <WizardStepIntro subtitle={subtitle} title="Добавьте фото" />

      {isEmpty ? (
        <Pressable
          accessibilityLabel="Добавить фото"
          accessibilityRole="button"
          onPress={openAddSheet}
          style={({ pressed }) => [
            styles.upload,
            { borderColor: uploadBorderColor },
            pressed && styles.pressed,
          ]}
          testID="photo-upload"
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.uploadIcon}
          >
            <SymbolView
              accessible={false}
              name="camera"
              size={27}
              tintColor={colors.text}
              weight="semibold"
            />
          </View>
          <Text maxFontSizeMultiplier={1.3} style={styles.uploadTitle}>
            Добавить фото
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={styles.uploadSubtitle}>
            Сделать снимок или добавить из галереи
          </Text>
        </Pressable>
      ) : (
        <View>
          <View style={styles.head}>
            <Text maxFontSizeMultiplier={1.3} style={styles.headTitle}>
              Фото
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.headCount}>
              {`${photos.length} из ${MAX_PHOTOS}`}
            </Text>
          </View>
          <PhotoGrid
            canAdd={photos.length < MAX_PHOTOS}
            onAddPress={openAddSheet}
            onPhotoPress={handlePhotoPress}
            onReorderPhotos={onReorderPhotos}
            photos={photos}
          />
          <Text maxFontSizeMultiplier={1.4} style={styles.help}>
            Нажмите на фото, чтобы отредактировать
          </Text>
        </View>
      )}

      {error ? <FieldError message={error} /> : null}

      {notice ? (
        <Text
          accessibilityRole="alert"
          maxFontSizeMultiplier={1.4}
          style={styles.notice}
          testID="photo-notice"
        >
          {notice}
        </Text>
      ) : null}

      <PhotoAddSheet
        onClose={closeSheet}
        onHidden={handleSheetHidden}
        onPickGallery={handlePickGallery}
        onTakePhoto={handleTakePhoto}
        visible={sheetVisible && activeMedia === null}
      />

      {activeMedia !== null ? <StatusBar style="light" /> : null}
      <Modal
        animationType="none"
        onRequestClose={handleMediaRequestClose}
        presentationStyle="overFullScreen"
        statusBarTranslucent
        testID="photo-media-modal"
        transparent
        visible={activeMedia !== null && mediaPhoto !== undefined}
      >
        {activeMedia && mediaPhoto ? (
          activeMedia.mode === 'crop' ? (
            <CropEditorContent
              cancelRef={cropCancelRef}
              key={`crop-${mediaPhoto.id}-${mediaPhoto.originalUri || mediaPhoto.uri}`}
              onApply={handleCropApply}
              onCancel={handleCropCancel}
              photo={mediaPhoto}
            />
          ) : (
            <PhotoViewerContent
              initialIndex={activeMedia.index}
              key={`viewer-${activeMedia.index}-${photos.length}`}
              onClose={closeMedia}
              onCrop={handleViewerCrop}
              onDelete={handleViewerDelete}
              photos={photos.map((photo) => ({ uri: photo.uri }))}
              title={VIEWER_TITLE}
            />
          )
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  upload: {
    width: '100%',
    maxHeight: 440,
    aspectRatio: 4 / 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.88,
  },
  uploadIcon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
  },
  uploadTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    color: colors.text,
  },
  uploadSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textMuted,
    textAlign: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  headTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.24,
    color: colors.text,
  },
  headCount: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '400',
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
  help: {
    marginTop: 6,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '400',
    color: palette.ink['400'],
  },
  notice: {
    alignSelf: 'center',
    marginTop: 12,
    maxWidth: 330,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: palette.ink['900'],
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '600',
    textAlign: 'center',
    color: palette.paper['0'],
  },
});
