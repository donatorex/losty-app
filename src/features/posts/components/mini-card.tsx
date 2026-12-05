import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { formatPostMeta, getPostTitle } from '@/features/posts/post-format';
import type { PostSummary } from '@/features/posts/sample-posts';
import { easeSheet } from '@/theme/easing';
import { colors, motion, palette, radii, shadows, typography } from '@/theme/tokens';

const CARD_GAP = 14;
const CARD_PADDING = 12;
const PHOTO_SIZE = 84;
const DISMISS_DISTANCE = 70;
const DISMISS_VELOCITY = 600;
const HIDDEN_EXTRA = 32;
const HIDDEN_FALLBACK = 200;

type MiniCardProps = {
  post: PostSummary;
  open: boolean;
  onOpen: () => void;
  onDismiss: () => void;
  onHidden: (postId: string) => void;
};

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function MiniCard({ post, open, onOpen, onDismiss, onHidden }: MiniCardProps) {
  const translateY = useSharedValue(HIDDEN_FALLBACK);
  const cardHeight = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  const title = getPostTitle(post);
  const breed = post.breed.trim();
  const meta = formatPostMeta(post);
  const gradient = useMemo(
    () => [hexToRgba(palette.status[post.kind], 0.19), 'rgba(255, 255, 255, 0)'] as const,
    [post.kind],
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      cardHeight.set(event.nativeEvent.layout.height);
    },
    [cardHeight],
  );

  useEffect(() => {
    const hidden = cardHeight.get() > 0 ? cardHeight.get() + HIDDEN_EXTRA : HIDDEN_FALLBACK;

    if (reducedMotion) {
      translateY.set(open ? 0 : hidden);
      if (!open) onHidden(post.id);
      return;
    }

    if (open) {
      translateY.set(withTiming(0, { duration: motion.sheet, easing: easeSheet }));
      return;
    }

    translateY.set(
      withTiming(hidden, { duration: motion.sheet, easing: easeSheet }, (finished) => {
        if (finished) runOnJS(onHidden)(post.id);
      }),
    );
  }, [cardHeight, onHidden, open, post.id, reducedMotion, translateY]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-10, 10])
        .onStart(() => {
          cancelAnimation(translateY);
        })
        .onUpdate((event) => {
          translateY.set(event.translationY > 0 ? event.translationY : 0);
        })
        .onEnd((event) => {
          const shouldDismiss =
            event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY;

          if (shouldDismiss) {
            runOnJS(onDismiss)();
            return;
          }

          translateY.set(
            reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 240, mass: 0.9 }),
          );
        }),
    [onDismiss, reducedMotion, translateY],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View onLayout={handleLayout} style={[styles.shadow, animatedStyle]}>
        <View style={styles.card}>
          <LinearGradient
            colors={gradient}
            locations={[0, 0.62]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Открыть объявление: ${title}`}
            onPress={onOpen}
            style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
          >
            {post.photo ? (
              <Image
                accessible={false}
                resizeMode="cover"
                source={post.photo}
                style={styles.photo}
              />
            ) : (
              <View style={styles.photo} />
            )}

            <View style={styles.body}>
              <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={styles.title}>
                {title}
              </Text>
              {breed ? (
                <Text
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={1.4}
                  numberOfLines={1}
                  style={styles.breed}
                >
                  {breed}
                </Text>
              ) : null}
              {meta ? (
                <Text
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={1.4}
                  numberOfLines={1}
                  style={styles.meta}
                >
                  {meta}
                </Text>
              ) : null}
            </View>

            <View pointerEvents="none" style={styles.chevron}>
              <SymbolView
                name="chevron.right"
                size={15}
                tintColor={palette.ink['400']}
                weight="semibold"
              />
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadows['2'],
  },
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CARD_GAP,
    padding: CARD_PADDING,
  },
  pressed: {
    opacity: 0.96,
  },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: radii.md,
    backgroundColor: palette.paper['100'],
  },
  body: {
    flex: 1,
    flexShrink: 1,
    justifyContent: 'center',
  },
  title: {
    ...typography.headline,
    color: colors.text,
  },
  breed: {
    ...typography.footnote,
    color: colors.textMuted,
    marginTop: 1,
  },
  meta: {
    ...typography.caption1,
    color: palette.ink['400'],
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  chevron: {
    flexShrink: 0,
    marginLeft: 2,
  },
});
