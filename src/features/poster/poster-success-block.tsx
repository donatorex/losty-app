import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { PostDetail } from '@/features/posts/post-detail';
import { easeOut } from '@/theme/easing';
import { colors, motion, shadows } from '@/theme/tokens';

import { getPosterCacheKey } from './poster-cache';
import { PosterSkeleton } from './poster-skeleton';
import { A4_RATIO, PosterSurface } from './poster-surface';
import { PosterViewer } from './poster-viewer';
import { usePosterDocument } from './use-poster-document';

const POSTER_MAX_WIDTH = 160;
const POSTER_MIN_WIDTH = 84;
const CAPTION_RESERVE = 34;
const SKELETON_FADE_MS = motion.base;
const SKELETON_FADE_TIMER_MS = SKELETON_FADE_MS + 10;
const NUDGE_UP_MS = motion.fast;
const NUDGE_SETTLE_MS = motion.fast;
const NUDGE_SCALE = 1.03;
const NUDGE_Y = -4;

export type PosterSuccessBlockProps = {
  post: PostDetail;
  mapImage: string;
  onUnavailable?: () => void;
};

export function PosterSuccessBlock({ post, mapImage, onUnavailable }: PosterSuccessBlockProps) {
  const document = usePosterDocument(post, mapImage);
  const cacheKey = getPosterCacheKey(post, mapImage);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const [readyHtml, setReadyHtml] = useState<string | null>(null);
  const [surfaceError, setSurfaceError] = useState(false);
  const [skeletonMounted, setSkeletonMounted] = useState(true);
  const nudgedRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const nudgeScale = useSharedValue(1);
  const nudgeY = useSharedValue(0);
  const skeletonOpacity = useSharedValue(1);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox((previous) =>
      previous && Math.abs(previous.width - width) < 0.5 && Math.abs(previous.height - height) < 0.5
        ? previous
        : { width, height },
    );
  }, []);

  const unavailable = document.status === 'error' || surfaceError;
  const surfaceReady = document.html !== null && readyHtml === document.html;
  const revealed = document.status === 'ready' && surfaceReady && !unavailable;

  const posterWidth = box
    ? Math.min(
        POSTER_MAX_WIDTH,
        Math.max(
          POSTER_MIN_WIDTH,
          Math.min(box.width, Math.max(0, box.height - CAPTION_RESERVE - 10) * A4_RATIO),
        ),
      )
    : POSTER_MAX_WIDTH;
  const posterHeight = posterWidth / A4_RATIO;

  useEffect(() => {
    if (unavailable) onUnavailable?.();
  }, [onUnavailable, unavailable]);

  useEffect(() => {
    if (!revealed) return;
    if (reducedMotion) {
      skeletonOpacity.set(0);
      return;
    }
    skeletonOpacity.set(withTiming(0, { duration: SKELETON_FADE_MS, easing: easeOut }));
    const timer = setTimeout(() => setSkeletonMounted(false), SKELETON_FADE_TIMER_MS);
    return () => clearTimeout(timer);
  }, [reducedMotion, revealed, skeletonOpacity]);

  useEffect(() => {
    if (!revealed || !document.fresh || nudgedRef.current) return;
    nudgedRef.current = true;
    if (reducedMotion) return;

    const phase = { easing: easeOut };
    nudgeScale.set(
      withSequence(
        withTiming(NUDGE_SCALE, { ...phase, duration: NUDGE_UP_MS }),
        withTiming(1, { ...phase, duration: NUDGE_SETTLE_MS }),
      ),
    );
    nudgeY.set(
      withSequence(
        withTiming(NUDGE_Y, { ...phase, duration: NUDGE_UP_MS }),
        withTiming(0, { ...phase, duration: NUDGE_SETTLE_MS }),
      ),
    );
  }, [document.fresh, nudgeScale, nudgeY, reducedMotion, revealed]);

  const nudgeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: nudgeY.get() }, { scale: nudgeScale.get() }],
  }));
  const skeletonStyle = useAnimatedStyle(() => ({ opacity: skeletonOpacity.get() }));

  const handleReady = useCallback(() => {
    if (!document.html) return;
    setReadyHtml(document.html);
    setSurfaceError(false);
  }, [document.html]);

  const handleWebError = useCallback(() => {
    setSurfaceError(true);
  }, []);

  if (unavailable) return null;

  if (!box) {
    return <View onLayout={handleLayout} style={styles.root} testID="poster-success-block" />;
  }

  const showSkeleton = skeletonMounted && !(reducedMotion && revealed);
  const skeletonAnimated = document.status === 'loading' || document.fresh;

  return (
    <View onLayout={handleLayout} style={styles.root} testID="poster-success-block">
      <Pressable
        accessibilityHint="Открывает постер для сохранения и печати"
        accessibilityLabel="Открыть постер"
        accessibilityRole="button"
        accessibilityState={{ disabled: !revealed }}
        disabled={!revealed}
        onPress={() => setViewerOpen(true)}
        style={({ pressed }) => [pressed && styles.posterPressed]}
        testID="poster-open"
      >
        <Animated.View
          style={[styles.posterShadow, { width: posterWidth, height: posterHeight }, nudgeStyle]}
        >
          {document.html ? (
            <PosterSurface
              html={document.html}
              onReady={handleReady}
              onWebError={handleWebError}
              style={{ width: posterWidth, height: posterHeight }}
              testID="poster-preview-surface"
            />
          ) : null}

          {showSkeleton ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.skeletonLayer,
                { width: posterWidth, height: posterHeight },
                skeletonStyle,
              ]}
              testID="poster-skeleton"
            >
              <PosterSkeleton
                animated={skeletonAnimated}
                height={posterHeight}
                width={posterWidth}
              />
            </Animated.View>
          ) : null}
        </Animated.View>
      </Pressable>

      <View style={styles.caption} testID="poster-caption">
        <Text maxFontSizeMultiplier={1.2} style={styles.captionAction}>
          Нажмите, чтобы открыть постер
        </Text>
      </View>

      {viewerOpen && document.html ? (
        <PosterViewer
          cacheKey={cacheKey}
          html={document.html}
          onClose={() => setViewerOpen(false)}
          postId={post.id}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  posterPressed: {
    opacity: 0.9,
  },
  posterShadow: {
    position: 'relative',
    borderRadius: 3,
    backgroundColor: colors.surface,
    ...shadows['2'],
    shadowOpacity: 0.2,
  },
  skeletonLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  caption: {
    marginTop: 10,
    alignItems: 'center',
    maxWidth: 260,
    paddingHorizontal: 4,
  },
  captionAction: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
});
