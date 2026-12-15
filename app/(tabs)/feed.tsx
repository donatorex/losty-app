import { useBottomTabBarHeight } from 'expo-router/js-tabs';

import { FeedScreen } from '@/features/feed/feed-screen';

export default function FeedTab() {
  const bottomInset = useBottomTabBarHeight();

  return <FeedScreen bottomInset={bottomInset} />;
}
