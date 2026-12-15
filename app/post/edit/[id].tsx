import { useLocalSearchParams, useRouter } from 'expo-router';

import { PostEditComingSoonScreen } from '@/features/posts/post-edit-coming-soon-screen';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function PostEditRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const postId = first(params.id);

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

  return <PostEditComingSoonScreen onBack={goBack} />;
}
