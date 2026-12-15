import { Image, Pressable, StyleSheet } from 'react-native';

import { distanceFromCenter } from '@/features/feed/feed-sort';
import { formatPostMeta, getPostTitle } from '@/features/posts/post-format';
import type { PostSummary } from '@/features/posts/sample-posts';
import { palette } from '@/theme/tokens';

type FeedTileProps = {
  post: PostSummary;
  width: number;
  onPress: () => void;
};

export function FeedTile({ post, width, onPress }: FeedTileProps) {
  const title = getPostTitle(post);
  const breed = post.breed.trim();
  const meta = formatPostMeta({
    eventAt: post.eventAt,
    distanceMeters: distanceFromCenter(post),
  });
  const accessibilityLabel = [title, breed, meta].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [{ width }, styles.tile, pressed && styles.pressed]}
    >
      {post.photo ? (
        <Image accessible={false} resizeMode="cover" source={post.photo} style={styles.photo} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    aspectRatio: 1,
    backgroundColor: palette.paper['100'],
  },
  pressed: {
    opacity: 0.9,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
