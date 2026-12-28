import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PostSummary } from '@/features/posts/sample-posts';
import { getDemoPublicProfile } from '@/features/profile/profile-data';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { useMyPosts } from '@/stores/my-posts';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function AuthorProfileRoute() {
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    initials?: string;
    postId?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const myPosts = useMyPosts();

  const id = first(params.id) ?? 'unknown';
  const postId = first(params.postId);
  const { profile, posts } = getDemoPublicProfile(
    id,
    {
      name: __DEV__ ? first(params.name) : undefined,
      initials: __DEV__ ? first(params.initials) : undefined,
      postId,
    },
    myPosts,
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (postId) {
      router.replace({ pathname: '/post/[id]', params: { id: postId } });
      return;
    }
    router.replace('/');
  };

  const openPost = (post: PostSummary) => {
    router.push({ pathname: '/post/[id]', params: { id: post.id } });
  };

  return (
    <ProfileScreen
      bottomInset={insets.bottom}
      isOwner={false}
      onBack={goBack}
      onOpenPost={openPost}
      posts={posts}
      profile={profile}
    />
  );
}
