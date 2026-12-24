import { router } from 'expo-router';

import { FoundWizard } from '@/features/create/found-wizard';

function handleClose() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

export default function CreateFoundScreen() {
  return (
    <FoundWizard
      onClose={handleClose}
      onGoToMap={() => router.replace('/')}
      onGoToProfile={() => router.replace('/profile')}
    />
  );
}
