import { router } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/js-tabs';

import type { PostSummary } from '@/features/posts/sample-posts';
import { DEMO_ME } from '@/features/profile/profile-data';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { useMyPostsStore } from '@/stores/my-posts';

export default function ProfileTab() {
  const bottomInset = useBottomTabBarHeight();
  const posts = useMyPostsStore((state) => state.posts);

  const openPost = (post: PostSummary) => {
    router.push({ pathname: '/post/[id]', params: { id: post.id } });
  };

  return (
    <ProfileScreen
      bottomInset={bottomInset}
      isOwner
      onCreatePost={() => router.push('/create/lost')}
      onOpenPost={openPost}
      onOpenSettings={() => router.push('/settings')}
      posts={posts}
      profile={DEMO_ME}
    />
  );
}
