import { router } from 'expo-router';

import { LostWizard } from '@/features/create/lost-wizard';
import { useMapUiStore } from '@/stores/map-ui';

function handleClose() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

function handleGoToMap(postId?: string) {
  if (postId) {
    useMapUiStore.getState().requestFocus(postId);
  }
  router.replace('/');
}

export default function CreateLostScreen() {
  return (
    <LostWizard
      onClose={handleClose}
      onGoToMap={handleGoToMap}
      onGoToProfile={() => router.replace('/profile')}
    />
  );
}
