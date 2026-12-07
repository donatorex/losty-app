import { ViewAnnotation } from '@maplibre/maplibre-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { pluralizePosts } from '@/features/posts/filters';
import { palette } from '@/theme/tokens';

type Props = {
  point: [number, number];
  count: number;
};

export function RadiusCounter({ point, count }: Props) {
  return (
    <ViewAnnotation id="radius-counter" lngLat={point} anchor="center">
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${pluralizePosts(count)} в радиусе`}
        style={styles.badge}
      >
        <Text style={styles.text}>{count}</Text>
      </View>
    </ViewAnnotation>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    borderRadius: 15,
    backgroundColor: palette.brand['500'],
    borderWidth: 2,
    borderColor: palette.paper['0'],
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 8,
  },
  text: {
    color: palette.ink['900'],
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
