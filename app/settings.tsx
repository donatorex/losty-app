import { useRouter } from 'expo-router';

import { SettingsComingSoonScreen } from '@/features/settings/settings-coming-soon-screen';

export default function SettingsRoute() {
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/profile');
  };

  return <SettingsComingSoonScreen onBack={goBack} />;
}
