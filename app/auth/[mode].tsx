import { useLocalSearchParams, useRouter } from 'expo-router';

import type { AuthMode } from '@/features/auth/auth-coming-soon-screen';
import { AuthComingSoonScreen } from '@/features/auth/auth-coming-soon-screen';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function AuthRoute() {
  const params = useLocalSearchParams<{ mode?: string; postId?: string }>();
  const router = useRouter();
  const mode: AuthMode = first(params.mode) === 'register' ? 'register' : 'login';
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

  return <AuthComingSoonScreen mode={mode} onBack={goBack} />;
}
