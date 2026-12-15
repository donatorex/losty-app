import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { FeedCard } from '@/features/feed/components/feed-card';
import { formatRelativeTime } from '@/features/posts/post-format';
import type { PostSummary } from '@/features/posts/sample-posts';
import { colors, radii, shadows, typography } from '@/theme/tokens';

type ProfilePostCardProps = {
  post: PostSummary;
  onPress: () => void;
  onDelete: () => void;
};

export function ProfilePostCard({ post, onPress, onDelete }: ProfilePostCardProps) {
  const swipeable = useRef<SwipeableMethods | null>(null);

  const handleDelete = () => {
    swipeable.current?.close();
    onDelete();
  };

  return (
    <View style={styles.shadow}>
      <ReanimatedSwipeable
        animationOptions={{
          mass: 1,
          damping: 22,
          stiffness: 260,
          overshootClamping: true,
        }}
        containerStyle={styles.swipeContainer}
        friction={2}
        overshootRight={false}
        ref={swipeable}
        renderRightActions={() => (
          <Pressable
            accessibilityLabel="Удалить объявление"
            accessibilityRole="button"
            onPress={handleDelete}
            style={styles.action}
          >
            <SymbolView
              accessible={false}
              name="trash"
              size={20}
              tintColor={colors.overlay}
              weight="semibold"
            />
            <Text maxFontSizeMultiplier={1.2} style={styles.actionText}>
              Удалить
            </Text>
          </Pressable>
        )}
        rightThreshold={40}
      >
        <FeedCard
          cardBorderColor={colors.surface}
          meta={formatRelativeTime(post.eventAt)}
          onPress={onPress}
          post={post}
          pressFeedback="none"
        />
      </ReanimatedSwipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadows['2'],
  },
  swipeContainer: {
    overflow: 'hidden',
    borderRadius: radii.lg,
    backgroundColor: colors.danger,
  },
  action: {
    width: 96,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actionText: {
    ...typography.caption2,
    color: colors.overlay,
    fontWeight: '700',
  },
});
