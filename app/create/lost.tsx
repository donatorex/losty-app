import { router } from 'expo-router';

import { LostWizard } from '@/features/create/lost-wizard';

function handleClose() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

export default function CreateLostScreen() {
  return (
    <LostWizard
      onClose={handleClose}
      onGoToMap={() => router.replace('/')}
      onGoToProfile={() => router.replace('/profile')}
    />
  );
}
