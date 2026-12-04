import type { ImageRequireSource } from 'react-native';

import type { PostSummary } from '@/features/posts/sample-posts';

type PinAssetKey = `pin-${PostSummary['kind']}-${PostSummary['species']}`;

// Static require resolves to a numeric asset id at runtime; RN types it broadly.
export const PIN_IMAGES: Record<PinAssetKey, ImageRequireSource> = {
  'pin-lost-cat': require('@/assets/pins/pin-lost-cat.png') as ImageRequireSource,
  'pin-lost-dog': require('@/assets/pins/pin-lost-dog.png') as ImageRequireSource,
  'pin-found-cat': require('@/assets/pins/pin-found-cat.png') as ImageRequireSource,
  'pin-found-dog': require('@/assets/pins/pin-found-dog.png') as ImageRequireSource,
};
