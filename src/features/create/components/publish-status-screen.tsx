import { useCallback, useEffect, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import FaceCat from '@/assets/faces/face-cat.svg';
import FaceDog from '@/assets/faces/face-dog.svg';
import { PosterSuccessBlock } from '@/features/poster/poster-success-block';
import type { PostDetail } from '@/features/posts/post-detail';
import type { Species } from '@/features/posts/sample-posts';
import { hexToRgba } from '@/theme/color';
import { easeOut, easeSheet } from '@/theme/easing';
import { colors, radii } from '@/theme/tokens';

const CENTER_PADDING_TOP = 238;
const RING_DURATION_MS = 1800;
const RING_STAGGER_MS = 600;
const BREATH_DURATION_MS = 1600;
const MARK_IN_DURATION_MS = 420;
const PUBLISH_TITLE_FADE_MS = 240;
const TITLE_DELAY_MS = 180;
const COPY_DELAY_MS = 240;
const TEXT_RISE_DURATION_MS = 280;
const TEXT_RISE_OFFSET = 8;
const ACTION_SLIDE_OFFSET = 132;
const PRIMARY_ACTION_DELAY_MS = 520;
const PRIMARY_ACTION_DURATION_MS = 320;
const SECONDARY_ACTION_DELAY_MS = 860;
const SECONDARY_ACTION_DURATION_MS = 260;
const RING_BORDER_COLOR = hexToRgba(colors.brand, 0.55);
const easeBreath = Easing.bezier(0.42, 0, 0.58, 1);

export type PublishStatus = 'publishing' | 'success';

export type PublishStatusScreenProps = {
  status: PublishStatus;
  species: Species | null;
  posterPost?: PostDetail | null;
  posterMapImage?: string | null;
  onGoToMap: () => void;
  onGoToProfile: () => void;
};

type SignalRingProps = {
  delayMs: number;
  reducedOpacity: number;
  reducedScale: number;
  hideInReducedMotion?: boolean;
};

function SignalRing({
  delayMs,
  reducedOpacity,
  reducedScale,
  hideInReducedMotion = false,
}: SignalRingProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(0);
      return;
    }
    progress.set(
      withDelay(
        delayMs,
        withRepeat(withTiming(1, { duration: RING_DURATION_MS, easing: easeOut }), -1, false),
      ),
    );
  }, [delayMs, progress, reducedMotion]);

  const ringStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        opacity: hideInReducedMotion ? 0 : reducedOpacity,
        transform: [{ scale: reducedScale }],
      };
    }

    const value = progress.get();

    return {
      opacity: 0.5 * (1 - value),
      transform: [{ scale: 0.8 + value * 1.05 }],
    };
  });

  if (reducedMotion && hideInReducedMotion) return null;

  return <Animated.View pointerEvents="none" style={[styles.ring, ringStyle]} />;
}

function PublishingCore({ species }: { species: Species }) {
  const reducedMotion = useReducedMotion();
  const breath = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      breath.set(0);
      return;
    }
    breath.set(
      withRepeat(withTiming(1, { duration: BREATH_DURATION_MS, easing: easeBreath }), -1, true),
    );
  }, [breath, reducedMotion]);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + breath.get() * 0.045 }],
  }));

  return (
    <Animated.View style={[styles.core, coreStyle]} testID="publish-core">
      <View style={styles.face} testID={`publish-face-${species}`}>
        {species === 'dog' ? (
          <FaceDog height={34} width={44} />
        ) : (
          <FaceCat height={34} width={40} />
        )}
      </View>
    </Animated.View>
  );
}

function PublishingMark({ species }: { species: Species | null }) {
  const faceSpecies: Species = species ?? 'cat';

  return (
    <View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.publishMark}
      testID="publish-mark"
    >
      <SignalRing delayMs={0} reducedOpacity={0} reducedScale={1} />
      <SignalRing delayMs={RING_STAGGER_MS} reducedOpacity={0.2} reducedScale={1.35} />
      <SignalRing
        delayMs={RING_STAGGER_MS * 2}
        hideInReducedMotion
        reducedOpacity={0}
        reducedScale={1}
      />
      <PublishingCore species={faceSpecies} />
    </View>
  );
}

function PublishingTitle() {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(1);
      return;
    }
    progress.set(withTiming(1, { duration: PUBLISH_TITLE_FADE_MS, easing: easeOut }));
  }, [progress, reducedMotion]);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
  }));

  return (
    <Animated.View style={titleStyle}>
      <Text maxFontSizeMultiplier={1.3} style={styles.publishTitle}>
        Публикуем объявление…
      </Text>
    </Animated.View>
  );
}

function SuccessMark() {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(1);
      return;
    }
    progress.set(withTiming(1, { duration: MARK_IN_DURATION_MS, easing: easeOut }));
  }, [progress, reducedMotion]);

  const markStyle = useAnimatedStyle(() => {
    const value = progress.get();

    return {
      opacity: value,
      transform: [{ scale: 0.7 + value * 0.3 }],
    };
  });

  return (
    <Animated.View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.successMark, markStyle]}
      testID="publish-success-mark"
    >
      <SymbolView
        accessible={false}
        name="checkmark"
        size={32}
        tintColor={colors.text}
        weight="semibold"
      />
    </Animated.View>
  );
}

function SuccessText() {
  const reducedMotion = useReducedMotion();
  const titleProgress = useSharedValue(reducedMotion ? 1 : 0);
  const copyProgress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      titleProgress.set(1);
      copyProgress.set(1);
      return;
    }
    titleProgress.set(
      withDelay(
        TITLE_DELAY_MS,
        withTiming(1, { duration: TEXT_RISE_DURATION_MS, easing: easeOut }),
      ),
    );
    copyProgress.set(
      withDelay(COPY_DELAY_MS, withTiming(1, { duration: TEXT_RISE_DURATION_MS, easing: easeOut })),
    );
  }, [copyProgress, reducedMotion, titleProgress]);

  const titleStyle = useAnimatedStyle(() => {
    const value = titleProgress.get();

    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * TEXT_RISE_OFFSET }],
    };
  });

  const copyStyle = useAnimatedStyle(() => {
    const value = copyProgress.get();

    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * TEXT_RISE_OFFSET }],
    };
  });

  return (
    <>
      <Animated.View style={[styles.titleWrap, titleStyle]}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.successTitle}>
          Объявление опубликовано
        </Text>
      </Animated.View>
      <Animated.View style={[styles.copyWrap, copyStyle]}>
        <Text maxFontSizeMultiplier={1.4} style={styles.successCopy}>
          Его уже видно на карте и в вашем профиле.
        </Text>
      </Animated.View>
    </>
  );
}

type StatusActionsProps = {
  onGoToMap: () => void;
  onGoToProfile: () => void;
};

function StatusActions({ onGoToMap, onGoToProfile }: StatusActionsProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const primaryProgress = useSharedValue(reducedMotion ? 1 : 0);
  const secondaryProgress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      primaryProgress.set(1);
      secondaryProgress.set(1);
      return;
    }
    primaryProgress.set(
      withDelay(
        PRIMARY_ACTION_DELAY_MS,
        withTiming(1, { duration: PRIMARY_ACTION_DURATION_MS, easing: easeSheet }),
      ),
    );
    secondaryProgress.set(
      withDelay(
        SECONDARY_ACTION_DELAY_MS,
        withTiming(1, { duration: SECONDARY_ACTION_DURATION_MS, easing: easeSheet }),
      ),
    );
  }, [primaryProgress, reducedMotion, secondaryProgress]);

  const primaryStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - primaryProgress.get()) * ACTION_SLIDE_OFFSET }],
  }));

  const secondaryStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - secondaryProgress.get()) * ACTION_SLIDE_OFFSET }],
  }));

  return (
    <View style={[styles.actions, { paddingBottom: insets.bottom + 24 }]} testID="publish-actions">
      <View style={styles.actionsClip}>
        <Animated.View style={primaryStyle}>
          <Pressable
            accessibilityRole="button"
            onPress={onGoToMap}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
            testID="publish-go-map"
          >
            <Text maxFontSizeMultiplier={1.3} style={styles.primaryLabel}>
              На карту
            </Text>
          </Pressable>
        </Animated.View>
        <Animated.View style={secondaryStyle}>
          <Pressable
            accessibilityRole="button"
            onPress={onGoToProfile}
            style={({ pressed }) => [styles.textButton, pressed && styles.textButtonPressed]}
            testID="publish-go-profile"
          >
            <Text maxFontSizeMultiplier={1.4} style={styles.textButtonLabel}>
              В профиль
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

export function PublishStatusScreen({
  status,
  species,
  posterPost,
  posterMapImage,
  onGoToMap,
  onGoToProfile,
}: PublishStatusScreenProps) {
  const insets = useSafeAreaInsets();
  const [posterHidden, setPosterHidden] = useState(false);
  const handlePosterUnavailable = useCallback(() => setPosterHidden(true), []);
  const poster =
    posterPost?.kind === 'lost' && posterMapImage
      ? { post: posterPost, mapImage: posterMapImage }
      : null;
  const showPoster = Boolean(poster && !posterHidden);

  if (status === 'publishing') {
    return (
      <View
        accessibilityLabel="Публикуем объявление"
        accessibilityLiveRegion="polite"
        accessibilityRole="progressbar"
        style={[styles.root, { paddingTop: insets.top }]}
        testID="publish-publishing"
      >
        <View style={styles.center}>
          <View style={styles.hero}>
            <View style={styles.markSlot} testID="publish-mark-slot">
              <PublishingMark species={species} />
            </View>
            <PublishingTitle />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      accessibilityViewIsModal
      style={[styles.root, { paddingTop: insets.top }]}
      testID="publish-success"
    >
      <View style={[styles.center, showPoster && styles.centerWithPoster]}>
        <View style={styles.hero}>
          <View style={styles.markSlot} testID="publish-mark-slot">
            <SuccessMark />
          </View>
          <SuccessText />
        </View>
        {showPoster && poster ? (
          <PosterSuccessBlock
            mapImage={poster.mapImage}
            onUnavailable={handlePosterUnavailable}
            post={poster.post}
          />
        ) : null}
      </View>
      <StatusActions onGoToMap={onGoToMap} onGoToProfile={onGoToProfile} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    minHeight: 0,
    alignItems: 'center',
    paddingTop: CENTER_PADDING_TOP,
    paddingHorizontal: 28,
  },
  centerWithPoster: {
    paddingTop: 140,
  },
  hero: {
    width: '100%',
    alignItems: 'center',
  },
  markSlot: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  publishMark: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: RING_BORDER_COLOR,
  },
  core: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
    zIndex: 2,
  },
  face: {
    height: 34,
    maxWidth: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.text,
    textAlign: 'center',
  },
  successMark: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
  },
  titleWrap: {
    width: '100%',
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.text,
    textAlign: 'center',
  },
  copyWrap: {
    maxWidth: 280,
    marginTop: 8,
    alignItems: 'center',
  },
  successCopy: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  actions: {
    flexShrink: 0,
    paddingHorizontal: 20,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  actionsClip: {
    gap: 2,
    overflow: 'hidden',
  },
  primaryButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  primaryButtonPressed: {
    backgroundColor: colors.brandPressed,
  },
  primaryLabel: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.16,
    color: colors.text,
  },
  textButton: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  textButtonPressed: {
    opacity: 0.65,
  },
  textButtonLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
