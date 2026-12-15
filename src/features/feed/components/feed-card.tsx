import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { distanceFromCenter } from '@/features/feed/feed-sort';
import { formatPostMeta, getPostTitle } from '@/features/posts/post-format';
import type { PostSummary } from '@/features/posts/sample-posts';
import { hexToRgba } from '@/theme/color';
import { colors, palette, radii, shadows, typography } from '@/theme/tokens';

const PHOTO_SIZE = 100;
const CARD_PADDING = 10;
const CARD_GAP = 14;

type FeedCardProps = {
  post: PostSummary;
  onPress: () => void;
  meta?: string;
  cardBorderColor?: string;
  pressFeedback?: 'opacity' | 'none';
};

export function FeedCard({
  post,
  onPress,
  meta: metaOverride,
  cardBorderColor,
  pressFeedback = 'opacity',
}: FeedCardProps) {
  const title = getPostTitle(post);
  const breed = post.breed.trim();
  const meta =
    metaOverride ??
    formatPostMeta({
      eventAt: post.eventAt,
      distanceMeters: distanceFromCenter(post),
    });
  const gradient = useMemo(
    () => [hexToRgba(palette.status[post.kind], 0.19), 'rgba(255, 255, 255, 0)'] as const,
    [post.kind],
  );
  const accessibilityLabel = [title, breed, meta].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.shadow,
        pressed && pressFeedback === 'opacity' && styles.pressed,
      ]}
    >
      <View style={[styles.card, cardBorderColor ? { borderColor: cardBorderColor } : null]}>
        <LinearGradient
          colors={gradient}
          locations={[0, 0.62]}
          pointerEvents="none"
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {post.photo ? (
          <Image accessible={false} resizeMode="cover" source={post.photo} style={styles.photo} />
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
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadows['2'],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CARD_GAP,
    padding: CARD_PADDING,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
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
    minWidth: 0,
    justifyContent: 'center',
  },
  title: {
    ...typography.headline,
    color: colors.text,
  },
  breed: {
    marginTop: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  meta: {
    ...typography.caption1,
    marginTop: 2,
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
  chevron: {
    flexShrink: 0,
  },
});
