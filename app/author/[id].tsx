import { useLocalSearchParams, useRouter } from 'expo-router';

import { AuthorProfileScreen } from '@/features/posts/author-profile-screen';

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
  const postId = first(params.postId);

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

  return (
    <AuthorProfileScreen
      initials={__DEV__ ? first(params.initials) : undefined}
      name={__DEV__ ? first(params.name) : undefined}
      onBack={goBack}
    />
  );
}
