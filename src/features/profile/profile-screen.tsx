import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';

import { FeedCard } from '@/features/feed/components/feed-card';
import { formatRelativeTime } from '@/features/posts/post-format';
import type { PostSummary } from '@/features/posts/sample-posts';
import { ClosePostSheet } from '@/features/profile/components/close-post-sheet';
import { ProfileEmpty } from '@/features/profile/components/profile-empty';
import { ProfileHeader } from '@/features/profile/components/profile-header';
import { ProfilePostCard } from '@/features/profile/components/profile-post-card';
import { PostRemovalToast } from '@/features/profile/components/post-removal-toast';
import type { ProfileData } from '@/features/profile/profile-data';
import { colors, palette, spacing } from '@/theme/tokens';
import { useMyPostsStore } from '@/stores/my-posts';

export type ProfileScreenProps = {
  profile: ProfileData;
  posts: PostSummary[];
  isOwner: boolean;
  bottomInset?: number;
  onOpenPost: (post: PostSummary) => void;
  onOpenSettings?: () => void;
  onCreatePost?: () => void;
  onBack?: () => void;
};

function Separator() {
  return <View style={styles.separator} />;
}

function SectionTitle({ isOwner }: { isOwner: boolean }) {
  return (
    <View style={styles.section}>
      <Text maxFontSizeMultiplier={1.3} style={styles.sectionTitle}>
        {isOwner ? 'Мои объявления' : 'Объявления'}
      </Text>
    </View>
  );
}

export function ProfileScreen({
  profile,
  posts,
  isOwner,
  bottomInset = 0,
  onOpenPost,
  onOpenSettings,
  onCreatePost,
  onBack,
}: ProfileScreenProps) {
  const [sheetPost, setSheetPost] = useState<PostSummary | null>(null);
  const removeWithUndo = useMyPostsStore((state) => state.removeWithUndo);

  const requestDelete = useCallback((post: PostSummary) => setSheetPost(post), []);
  const closeSheet = useCallback(() => setSheetPost(null), []);

  const handleRemove = useCallback(() => {
    if (!sheetPost || !isOwner) return;
    removeWithUndo(sheetPost.id);
    setSheetPost(null);
  }, [isOwner, removeWithUndo, sheetPost]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<PostSummary>) => (
      <View style={styles.cardWrap}>
        {isOwner ? (
          <ProfilePostCard
            onDelete={() => requestDelete(item)}
            onPress={() => onOpenPost(item)}
            post={item}
          />
        ) : (
          <FeedCard
            meta={formatRelativeTime(item.eventAt)}
            onPress={() => onOpenPost(item)}
            post={item}
          />
        )}
      </View>
    ),
    [isOwner, onOpenPost, requestDelete],
  );

  return (
    <View style={styles.root}>
      <FlatList
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        data={posts}
        ItemSeparatorComponent={Separator}
        keyExtractor={(post) => post.id}
        ListEmptyComponent={
          <ProfileEmpty isOwner={isOwner} onCreate={isOwner ? onCreatePost : undefined} />
        }
        ListHeaderComponent={
          <>
            <ProfileHeader
              isOwner={isOwner}
              onBack={onBack}
              onOpenSettings={isOwner ? onOpenSettings : undefined}
              postCount={posts.length}
              profile={profile}
            />
            {posts.length > 0 ? <SectionTitle isOwner={isOwner} /> : null}
          </>
        }
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />

      <ClosePostSheet
        onClose={closeSheet}
        onDelete={handleRemove}
        onResolve={handleRemove}
        post={sheetPost}
        visible={sheetPost !== null}
      />

      <PostRemovalToast bottomOffset={isOwner ? 8 : bottomInset + 8} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    flex: 1,
  },
  content: {
    paddingTop: 0,
  },
  cardWrap: {
    paddingHorizontal: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  section: {
    paddingTop: spacing.md,
    paddingBottom: 9,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: palette.ink['400'],
  },
});
