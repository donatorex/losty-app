import type { ImageSourcePropType } from 'react-native';

export const POST_PHOTOS = {
  cat1: require('@/assets/images/posts/cat-1.jpg') as ImageSourcePropType,
  cat2: require('@/assets/images/posts/cat-2.jpg') as ImageSourcePropType,
  cat3: require('@/assets/images/posts/cat-3.jpg') as ImageSourcePropType,
  dog1: require('@/assets/images/posts/dog-1.jpg') as ImageSourcePropType,
  dog2: require('@/assets/images/posts/dog-2.jpg') as ImageSourcePropType,
  dog3: require('@/assets/images/posts/dog-3.jpg') as ImageSourcePropType,
} as const;
