import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPostDetail } from '@/features/posts/post-detail';
import { PostDetailScreen } from '@/features/posts/post-detail-screen';
import { isMyPostId } from '@/features/profile/profile-data';
import { useMapUiStore } from '@/stores/map-ui';
import { useMyPostsStore } from '@/stores/my-posts';
import { colors, radii, typography } from '@/theme/tokens';

function NotFound({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.notFound, { paddingTop: insets.top + 20 }]}>
      <Text maxFontSizeMultiplier={1.3} style={styles.notFoundTitle}>
        Объявление не найдено
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={styles.notFoundText}>
        Возможно, оно удалено или ссылка устарела.
      </Text>
      <Pressable
        accessibilityLabel="Назад"
        accessibilityRole="button"
        onPress={onBack}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.backText}>Назад</Text>
      </Pressable>
    </View>
  );
}

export default function PostDetailRoute() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const post = id ? getPostDetail(id) : null;
  const isOwner = id ? isMyPostId(id) : false;
  const myPosts = useMyPostsStore((state) => state.posts);
  const pending = useMyPostsStore((state) => state.pending);
  const removeWithUndo = useMyPostsStore((state) => state.removeWithUndo);
  const removedMine =
    isOwner && id !== undefined
      ? !myPosts.some((item) => item.id === id) && pending?.removed.post.id !== id
      : false;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  if (!post || removedMine) return <NotFound onBack={goBack} />;

  const showOnMap = () => {
    useMapUiStore.getState().requestFocus(post.id);
    if (router.canGoBack()) {
      router.dismissTo('/');
      return;
    }
    router.replace('/');
  };

  return (
    <PostDetailScreen
      isOwner={isOwner}
      onBack={goBack}
      onDeleted={goBack}
      onEdit={() => router.push({ pathname: '/post/edit/[id]', params: { id: post.id } })}
      onOpenAuth={(mode) =>
        router.push({ pathname: '/auth/[mode]', params: { mode, postId: post.id } })
      }
      onOpenAuthor={(authorId) =>
        router.push({
          pathname: '/author/[id]',
          params: {
            id: authorId,
            postId: post.id,
            ...(__DEV__ ? { name: post.author.name, initials: post.author.initials } : {}),
          },
        })
      }
      onRemovePost={() => {
        removeWithUndo(post.id);
      }}
      onShowOnMap={showOnMap}
      post={post}
    />
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: colors.background,
  },
  notFoundTitle: {
    ...typography.title2,
    color: colors.text,
    textAlign: 'center',
  },
  notFoundText: {
    ...typography.body,
    marginTop: 8,
    marginBottom: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  backButton: {
    minWidth: 140,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  backText: {
    ...typography.callout,
    color: colors.text,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
