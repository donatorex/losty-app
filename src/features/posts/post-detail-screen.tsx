import { useCallback, useMemo, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AuthMode } from '@/features/auth/auth-coming-soon-screen';
import { ClosePostSheet } from '@/features/profile/components/close-post-sheet';
import { AuthorActionsBar, AUTHOR_ACTIONS_BAR_HEIGHT } from './components/author-actions-bar';
import { LoginSheet } from './components/login-sheet';
import { PhotoViewer } from './components/photo-viewer';
import { PostCarousel } from './components/post-carousel';
import { PostFacts } from './components/post-facts';
import { PostOwnerActionsBar, OWNER_ACTIONS_BAR_HEIGHT } from './components/post-owner-actions-bar';
import type { PostDetail } from './post-detail';
import { buildPostFacts } from './post-facts';
import { formatPostMeta, getPostTitle } from './post-format';
import { colors, palette, typography } from '@/theme/tokens';

type PostDetailScreenProps = {
  post: PostDetail;
  isOwner?: boolean;
  onBack: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onOpenAuthor: (authorId: string) => void;
  onEdit?: () => void;
  onShowOnMap?: () => void;
  onRemovePost?: () => boolean | void;
  onDeleted?: () => void;
};

export function PostDetailScreen({
  post,
  isOwner = false,
  onBack,
  onOpenAuth,
  onOpenAuthor,
  onEdit,
  onShowOnMap,
  onRemovePost,
  onDeleted,
}: PostDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const [loginVisible, setLoginVisible] = useState(false);
  const [photoViewerIndex, setPhotoViewerIndex] = useState<number | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  const title = getPostTitle(post);
  const breed = post.breed.trim();
  const description = post.description.trim();
  const meta = formatPostMeta(post);
  const facts = useMemo(() => buildPostFacts(post), [post]);

  const handleShare = useCallback(() => {
    const message = `${[title, breed].filter(Boolean).join('\n')}\n\nLosty`;
    void Share.share({ message }).catch(() => undefined);
  }, [breed, title]);

  const openLogin = useCallback(() => setLoginVisible(true), []);
  const closeLogin = useCallback(() => setLoginVisible(false), []);
  const openAuth = useCallback(
    (mode: AuthMode) => {
      setLoginVisible(false);
      onOpenAuth(mode);
    },
    [onOpenAuth],
  );

  const openSheet = useCallback(() => setSheetVisible(true), []);
  const closeSheet = useCallback(() => setSheetVisible(false), []);
  const handleRemove = useCallback(() => {
    if (!onRemovePost) return;
    setSheetVisible(false);
    const removed = onRemovePost();
    if (removed === false) return;
    onDeleted?.();
  }, [onDeleted, onRemovePost]);

  const barHeight = isOwner ? OWNER_ACTIONS_BAR_HEIGHT : AUTHOR_ACTIONS_BAR_HEIGHT;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: barHeight + Math.max(insets.bottom, 10) + 20,
        }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <PostCarousel
          onBack={onBack}
          onOpenPhoto={setPhotoViewerIndex}
          onShare={handleShare}
          photos={post.photos}
          title={title}
        />

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
              {title}
            </Text>
            {meta ? (
              <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.titleMeta}>
                {meta}
              </Text>
            ) : null}
          </View>
          {breed ? (
            <Text maxFontSizeMultiplier={1.4} style={styles.breed}>
              {breed}
            </Text>
          ) : null}

          <PostFacts facts={facts} />

          {description ? (
            <>
              <Text maxFontSizeMultiplier={1.4} style={styles.sectionTitle}>
                Описание
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={styles.description}>
                {description}
              </Text>
            </>
          ) : null}
        </View>
      </ScrollView>

      {isOwner ? (
        <PostOwnerActionsBar onDelete={openSheet} onEdit={onEdit} onShowOnMap={onShowOnMap} />
      ) : (
        <>
          <AuthorActionsBar
            author={post.author}
            contacts={post.contacts}
            onAuthorPress={() => onOpenAuthor(post.author.id)}
            onWrite={openLogin}
          />
          <LoginSheet
            onClose={closeLogin}
            onLogin={() => openAuth('login')}
            onRegister={() => openAuth('register')}
            visible={loginVisible}
          />
        </>
      )}

      {isOwner ? (
        <ClosePostSheet
          onClose={closeSheet}
          onDelete={handleRemove}
          onResolve={handleRemove}
          post={sheetVisible ? post : null}
          visible={sheetVisible}
        />
      ) : null}
      <PhotoViewer
        initialIndex={photoViewerIndex ?? 0}
        onClose={() => setPhotoViewerIndex(null)}
        photos={post.photos}
        title={title}
        visible={photoViewerIndex !== null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
  },
  title: {
    ...typography.title1,
    flex: 1,
    color: colors.text,
    letterSpacing: -0.5,
  },
  titleMeta: {
    ...typography.caption1,
    flexShrink: 0,
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
  breed: {
    ...typography.subhead,
    marginTop: 4,
    color: colors.textMuted,
  },
  sectionTitle: {
    ...typography.caption2,
    marginTop: 24,
    marginBottom: 9,
    color: palette.ink['400'],
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  description: {
    ...typography.body,
    color: colors.text,
  },
});
