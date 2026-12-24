import * as ImageManipulator from 'expo-image-manipulator';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  buildCropActions,
  clampCropOffsets,
  CROP_RATIO_OPTIONS,
  getCropFrameSize,
  getCropRect,
  MAX_CROP_ZOOM,
  MIN_CROP_ZOOM,
} from '@/features/create/crop-geometry';
import type { CropRatio, CropSize } from '@/features/create/crop-geometry';
import type { CreateFormPhoto } from '@/features/create/form-model';
import { colors, palette, radii } from '@/theme/tokens';

const MASK_COLOR = 'rgba(8,7,6,0.66)';
const APPLY_ERROR = 'Не удалось обрезать фото';
const LOAD_ERROR = 'Не удалось открыть фото';
const VIEWPORT_GAP = 32;

export type CropEditorPatch = {
  uri: string;
  cropRatio: CropRatio;
};

export type CropEditorContentProps = {
  photo: CreateFormPhoto;
  onCancel: () => void;
  onApply: (patch: CropEditorPatch) => void;
  cancelRef?: RefObject<(() => void) | null>;
};

export type CropEditorProps = {
  visible: boolean;
  photo: CreateFormPhoto;
  onCancel: () => void;
  onApply: (patch: CropEditorPatch) => void;
};

export type ImageSize = {
  width: number;
  height: number;
};

type EditorStatus = 'loading' | 'ready' | 'error';

type EditorState = {
  ratio: CropRatio;
  zoom: number;
  offsetX: number;
  offsetY: number;
  status: EditorStatus;
  imageSize: ImageSize | null;
  isApplying: boolean;
  applyError: string | null;
};

function normalizeCropRatio(ratio: CreateFormPhoto['cropRatio']): CropRatio {
  return ratio === '4:5' || ratio === '5:4' ? ratio : 'original';
}

function createEditorState(ratio: CreateFormPhoto['cropRatio']): EditorState {
  return {
    ratio: normalizeCropRatio(ratio),
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    status: 'loading',
    imageSize: null,
    isApplying: false,
    applyError: null,
  };
}

export function getImageSize(uri: string): Promise<ImageSize> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error),
    );
  });
}

function clampValue(value: number, min: number, max: number): number {
  'worklet';

  return Math.min(max, Math.max(min, value));
}

function getBoundsWorklet(
  frameWidth: number,
  frameHeight: number,
  imageWidth: number,
  imageHeight: number,
  zoom: number,
): { maxX: number; maxY: number } {
  'worklet';

  const safeFrameWidth = frameWidth > 0 ? frameWidth : 0;
  const safeFrameHeight = frameHeight > 0 ? frameHeight : 0;
  const safeImageWidth = imageWidth > 0 ? imageWidth : 1;
  const safeImageHeight = imageHeight > 0 ? imageHeight : 1;
  const base = Math.max(safeFrameWidth / safeImageWidth, safeFrameHeight / safeImageHeight);
  const scale = base * zoom;
  const displayWidth = safeImageWidth * scale;
  const displayHeight = safeImageHeight * scale;

  return {
    maxX: Math.max(0, (displayWidth - safeFrameWidth) / 2),
    maxY: Math.max(0, (displayHeight - safeFrameHeight) / 2),
  };
}

export function CropEditorContent({ photo, onCancel, onApply, cancelRef }: CropEditorContentProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const sourceUri = photo.originalUri || photo.uri;
  const initialRatio = normalizeCropRatio(photo.cropRatio);
  const [state, setState] = useState<EditorState>(() => createEditorState(photo.cropRatio));
  const [measuredViewport, setMeasuredViewport] = useState<CropSize | null>(null);
  const isApplyingRef = useRef(false);

  const zoomSV = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStartZoom = useSharedValue(1);

  useEffect(() => {
    let cancelled = false;

    isApplyingRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(createEditorState(initialRatio));
    zoomSV.set(1);
    translateX.set(0);
    translateY.set(0);
    pinchStartZoom.set(1);

    getImageSize(sourceUri)
      .then((size) => {
        if (cancelled) return;
        if (!(size.width > 0) || !(size.height > 0)) {
          setState((prev) => ({ ...prev, status: 'error' }));
          return;
        }
        setState((prev) => ({ ...prev, status: 'ready', imageSize: size }));
      })
      .catch(() => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, status: 'error' }));
      });

    return () => {
      cancelled = true;
    };
  }, [initialRatio, pinchStartZoom, sourceUri, translateX, translateY, zoomSV]);

  const handleViewportLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setMeasuredViewport((prev) =>
      prev && Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
        ? prev
        : { width, height },
    );
  }, []);

  const fallbackViewport =
    window.width > 0 && window.height > 0 ? { width: window.width, height: window.height } : null;
  const viewport = measuredViewport ?? fallbackViewport;
  const imageSize = state.imageSize;

  let frame: CropSize | null = null;
  if (
    viewport &&
    imageSize &&
    viewport.width > 0 &&
    viewport.height > 0 &&
    viewport.width - VIEWPORT_GAP > 0 &&
    viewport.height - VIEWPORT_GAP > 0
  ) {
    const size = getCropFrameSize({
      ratio: state.ratio,
      imageWidth: imageSize.width,
      imageHeight: imageSize.height,
      maxWidth: viewport.width - VIEWPORT_GAP,
      maxHeight: viewport.height - VIEWPORT_GAP,
    });
    if (size.width > 0 && size.height > 0) frame = size;
  }

  const frameWidth = frame?.width ?? 0;
  const frameHeight = frame?.height ?? 0;
  const imageWidth = imageSize?.width ?? 1;
  const imageHeight = imageSize?.height ?? 1;

  const baseScale =
    frame && imageSize
      ? Math.max(frame.width / imageSize.width, frame.height / imageSize.height)
      : 0;
  const baseWidth = imageSize ? imageSize.width * baseScale : 0;
  const baseHeight = imageSize ? imageSize.height * baseScale : 0;

  const frameLeft = viewport && frame ? (viewport.width - frame.width) / 2 : 0;
  const frameTop = viewport && frame ? (viewport.height - frame.height) / 2 : 0;
  const bottomMaskHeight = viewport && frame ? viewport.height - frameTop - frame.height : 0;
  const rightMaskWidth = viewport && frame ? viewport.width - frameLeft - frame.width : 0;

  const animatedImageStyle = useAnimatedStyle(() => {
    const zoom = zoomSV.get();
    const bounds = getBoundsWorklet(frameWidth, frameHeight, imageWidth, imageHeight, zoom);
    const x = clampValue(translateX.get(), -bounds.maxX, bounds.maxX);
    const y = clampValue(translateY.get(), -bounds.maxY, bounds.maxY);

    return {
      transform: [{ translateX: x }, { translateY: y }, { scale: zoom }],
    };
  });

  const commitTransform = useCallback((nextZoom: number, nextX: number, nextY: number) => {
    setState((prev) => {
      if (prev.zoom === nextZoom && prev.offsetX === nextX && prev.offsetY === nextY) return prev;
      return { ...prev, zoom: nextZoom, offsetX: nextX, offsetY: nextY };
    });
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .onStart(() => {
          panStartX.set(translateX.get());
          panStartY.set(translateY.get());
        })
        .onUpdate((event) => {
          const zoom = zoomSV.get();
          const bounds = getBoundsWorklet(frameWidth, frameHeight, imageWidth, imageHeight, zoom);
          translateX.set(
            clampValue(panStartX.get() + event.translationX, -bounds.maxX, bounds.maxX),
          );
          translateY.set(
            clampValue(panStartY.get() + event.translationY, -bounds.maxY, bounds.maxY),
          );
        })
        .onFinalize(() => {
          runOnJS(commitTransform)(zoomSV.get(), translateX.get(), translateY.get());
        }),
    [
      commitTransform,
      frameHeight,
      frameWidth,
      imageHeight,
      imageWidth,
      panStartX,
      panStartY,
      translateX,
      translateY,
      zoomSV,
    ],
  );

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onBegin(() => {
          pinchStartZoom.set(zoomSV.get());
        })
        .onUpdate((event) => {
          const nextZoom = clampValue(
            pinchStartZoom.get() * event.scale,
            MIN_CROP_ZOOM,
            MAX_CROP_ZOOM,
          );
          zoomSV.set(nextZoom);
          const bounds = getBoundsWorklet(
            frameWidth,
            frameHeight,
            imageWidth,
            imageHeight,
            nextZoom,
          );
          translateX.set(clampValue(translateX.get(), -bounds.maxX, bounds.maxX));
          translateY.set(clampValue(translateY.get(), -bounds.maxY, bounds.maxY));
        })
        .onFinalize(() => {
          runOnJS(commitTransform)(zoomSV.get(), translateX.get(), translateY.get());
        }),
    [
      commitTransform,
      frameHeight,
      frameWidth,
      imageHeight,
      imageWidth,
      pinchStartZoom,
      translateX,
      translateY,
      zoomSV,
    ],
  );

  const cropGesture = useMemo(
    () => Gesture.Simultaneous(panGesture, pinchGesture),
    [panGesture, pinchGesture],
  );

  const handleCancel = useCallback(() => {
    if (isApplyingRef.current) return;
    onCancel();
  }, [onCancel]);

  useEffect(() => {
    if (!cancelRef) return;
    cancelRef.current = handleCancel;
    return () => {
      cancelRef.current = null;
    };
  }, [cancelRef, handleCancel]);

  const handleSelectRatio = useCallback(
    (next: CropRatio) => {
      if (isApplyingRef.current) return;
      setState((prev) => ({
        ...prev,
        ratio: next,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        applyError: null,
      }));
      zoomSV.set(1);
      translateX.set(0);
      translateY.set(0);
      pinchStartZoom.set(1);
    },
    [pinchStartZoom, translateX, translateY, zoomSV],
  );

  const handleApply = useCallback(async () => {
    if (isApplyingRef.current) return;
    if (state.status !== 'ready' || !imageSize || !frame) return;
    if (frame.width <= 0 || frame.height <= 0) return;

    isApplyingRef.current = true;
    setState((prev) => ({ ...prev, isApplying: true, applyError: null }));

    try {
      const view = clampCropOffsets({
        frameWidth: frame.width,
        frameHeight: frame.height,
        imageWidth: imageSize.width,
        imageHeight: imageSize.height,
        zoom: state.zoom,
        offsetX: state.offsetX,
        offsetY: state.offsetY,
      });
      const rect = getCropRect({
        frameWidth: frame.width,
        frameHeight: frame.height,
        imageWidth: imageSize.width,
        imageHeight: imageSize.height,
        zoom: state.zoom,
        offsetX: view.offsetX,
        offsetY: view.offsetY,
      });
      const actions = buildCropActions(rect);
      const result = await ImageManipulator.manipulateAsync(sourceUri, actions, {
        compress: 0.9,
        format: ImageManipulator.SaveFormat.JPEG,
      });

      isApplyingRef.current = false;
      setState((prev) => ({ ...prev, isApplying: false }));
      onApply({ uri: result.uri, cropRatio: state.ratio });
    } catch {
      isApplyingRef.current = false;
      setState((prev) => ({ ...prev, isApplying: false, applyError: APPLY_ERROR }));
    }
  }, [frame, imageSize, onApply, sourceUri, state]);

  const isReady = state.status === 'ready' && imageSize !== null && frame !== null;
  const canApply = isReady && !state.isApplying;
  const showImage = isReady && viewport !== null && imageSize !== null && frame !== null;

  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={handleCancel}
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      testID="crop-editor"
    >
      <View style={styles.topBar}>
        <View pointerEvents="none" style={styles.titleWrap}>
          <Text maxFontSizeMultiplier={1.3} style={styles.title}>
            Обрезка
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Отмена"
          accessibilityRole="button"
          accessibilityState={{ disabled: state.isApplying }}
          disabled={state.isApplying}
          hitSlop={4}
          onPress={handleCancel}
          style={({ pressed }) => [
            styles.cancelButton,
            state.isApplying && styles.disabled,
            pressed && styles.pressed,
          ]}
          testID="crop-cancel"
        >
          <Text maxFontSizeMultiplier={1.4} style={styles.cancelText}>
            Отмена
          </Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Готово"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canApply }}
          disabled={!canApply}
          hitSlop={4}
          onPress={() => {
            void handleApply();
          }}
          style={({ pressed }) => [
            styles.doneButton,
            !canApply && styles.disabled,
            pressed && styles.pressed,
          ]}
          testID="crop-done"
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.doneText}>
            Готово
          </Text>
        </Pressable>
      </View>

      <View onLayout={handleViewportLayout} style={styles.viewport} testID="crop-viewport">
        {state.status === 'loading' ? (
          <View pointerEvents="none" style={styles.center}>
            <Text maxFontSizeMultiplier={1.4} style={styles.loadingText} testID="crop-loading">
              Загружаем фото…
            </Text>
          </View>
        ) : null}

        {state.status === 'error' ? (
          <View pointerEvents="none" style={styles.center}>
            <Text
              accessibilityRole="alert"
              maxFontSizeMultiplier={1.4}
              style={styles.errorText}
              testID="crop-load-error"
            >
              {LOAD_ERROR}
            </Text>
          </View>
        ) : null}

        {showImage && viewport && frame && imageSize ? (
          <GestureDetector gesture={cropGesture}>
            <View collapsable={false} style={StyleSheet.absoluteFill}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.imageWrap,
                  {
                    left: viewport.width / 2 - baseWidth / 2,
                    top: viewport.height / 2 - baseHeight / 2,
                    width: baseWidth,
                    height: baseHeight,
                  },
                  animatedImageStyle,
                ]}
              >
                <Image
                  accessibilityIgnoresInvertColors
                  resizeMode="contain"
                  source={{ uri: sourceUri }}
                  style={styles.image}
                  testID="crop-image"
                />
              </Animated.View>

              <View
                pointerEvents="none"
                style={[styles.mask, { top: 0, left: 0, right: 0, height: frameTop }]}
              />
              <View
                pointerEvents="none"
                style={[styles.mask, { bottom: 0, left: 0, right: 0, height: bottomMaskHeight }]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.mask,
                  { top: frameTop, left: 0, width: frameLeft, height: frame.height },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.mask,
                  { top: frameTop, right: 0, width: rightMaskWidth, height: frame.height },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.frame,
                  { left: frameLeft, top: frameTop, width: frame.width, height: frame.height },
                ]}
                testID="crop-frame"
              />
            </View>
          </GestureDetector>
        ) : null}
      </View>

      <View style={styles.controls}>
        <View style={styles.ratios}>
          {CROP_RATIO_OPTIONS.map((option) => {
            const selected = state.ratio === option.value;
            return (
              <Pressable
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: state.isApplying }}
                disabled={state.isApplying}
                key={option.value}
                onPress={() => handleSelectRatio(option.value)}
                style={({ pressed }) => [
                  styles.ratioButton,
                  selected && styles.ratioButtonSelected,
                  state.isApplying && styles.disabled,
                  pressed && styles.pressed,
                ]}
                testID={`crop-ratio-${option.value}`}
              >
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[styles.ratioText, selected && styles.ratioTextSelected]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
          Перетащите фото · масштаб двумя пальцами
        </Text>

        {state.applyError ? (
          <Text
            accessibilityRole="alert"
            maxFontSizeMultiplier={1.4}
            style={styles.applyErrorText}
            testID="crop-apply-error"
          >
            {state.applyError}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function CropEditor({ visible, photo, onCancel, onApply }: CropEditorProps) {
  const cancelRef = useRef<(() => void) | null>(null);
  if (!visible) return null;

  return (
    <>
      <StatusBar style="light" />
      <Modal
        animationType="none"
        onRequestClose={() => {
          const cancel = cancelRef.current;
          if (cancel) cancel();
          else onCancel();
        }}
        presentationStyle="overFullScreen"
        statusBarTranslucent
        testID="crop-editor-modal"
        transparent
        visible
      >
        <CropEditorContent
          cancelRef={cancelRef}
          onApply={onApply}
          onCancel={onCancel}
          photo={photo}
        />
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.ink['900'],
  },
  topBar: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: -0.24,
    color: palette.paper['0'],
  },
  cancelButton: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.84)',
  },
  doneButton: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  doneText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.text,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
  viewport: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
    color: 'rgba(255,255,255,0.7)',
  },
  errorText: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
    color: 'rgba(255,255,255,0.84)',
  },
  imageWrap: {
    position: 'absolute',
    zIndex: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  mask: {
    position: 'absolute',
    zIndex: 2,
    backgroundColor: MASK_COLOR,
  },
  frame: {
    position: 'absolute',
    zIndex: 3,
    borderWidth: 2,
    borderColor: palette.paper['0'],
    borderRadius: 2,
  },
  controls: {
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: palette.ink['900'],
  },
  ratios: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 9,
  },
  ratioButton: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratioButtonSelected: {
    borderColor: palette.paper['0'],
    backgroundColor: palette.paper['0'],
  },
  ratioText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.78)',
  },
  ratioTextSelected: {
    color: palette.ink['900'],
  },
  hint: {
    textAlign: 'center',
    fontSize: 11.5,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.48)',
  },
  applyErrorText: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '600',
    color: 'rgba(255,227,228,0.96)',
  },
});
