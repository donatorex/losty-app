import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ImageSourcePropType, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, palette, radii, shadows, typography } from '@/theme/tokens';

type PostCarouselProps = {
  photos: ImageSourcePropType[];
  title: string;
  onBack: () => void;
  onOpenPhoto: (index: number) => void;
  onShare: () => void;
};

export function PostCarousel({ photos, title, onBack, onOpenPhoto, onShare }: PostCarouselProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const height = Math.round(width * 0.76);
  const hasMultiple = photos.length > 1;

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(event.nativeEvent.contentOffset.x / width);
      setIndex(Math.max(0, Math.min(photos.length - 1, next)));
    },
    [photos.length, width],
  );

  return (
    <View style={{ width, height }}>
      {photos.length > 0 ? (
        <ScrollView
          decelerationRate="fast"
          horizontal
          onMomentumScrollEnd={handleMomentumEnd}
          pagingEnabled
          scrollEnabled={hasMultiple}
          showsHorizontalScrollIndicator={false}
        >
          {photos.map((photo, itemIndex) => (
            <Pressable
              accessibilityLabel={`Открыть фото ${itemIndex + 1}: ${title}`}
              accessibilityRole="button"
              key={itemIndex}
              onPress={() => onOpenPhoto(itemIndex)}
              style={({ pressed }) => ({ width, height, opacity: pressed ? 0.96 : 1 })}
            >
              <Image
                accessible={false}
                resizeMode="cover"
                source={photo}
                style={{ width, height }}
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.placeholder, { width, height }]} />
      )}

      <LinearGradient
        colors={['rgba(251,250,247,0.78)', 'rgba(251,250,247,0)']}
        pointerEvents="none"
        style={[styles.scrim, { height: insets.top + 32 }]}
      />

      <View style={[styles.topRow, { top: insets.top + 8 }]}>
        <Pressable
          accessibilityLabel="Назад"
          accessibilityRole="button"
          hitSlop={4}
          onPress={onBack}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <SymbolView name="chevron.left" size={18} tintColor={colors.text} weight="semibold" />
        </Pressable>

        <View style={styles.topRight}>
          {hasMultiple ? (
            <Text
              accessibilityLabel={`Фото ${index + 1} из ${photos.length}`}
              maxFontSizeMultiplier={1.3}
              style={styles.counter}
            >
              {index + 1} / {photos.length}
            </Text>
          ) : null}
          <Pressable
            accessibilityLabel="Поделиться"
            accessibilityRole="button"
            hitSlop={4}
            onPress={onShare}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <SymbolView
              name="square.and.arrow.up"
              size={18}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
        </View>
      </View>

      {hasMultiple ? (
        <View accessible={false} style={styles.dots} testID="post-carousel-dots">
          {photos.map((_, dotIndex) => (
            <View key={dotIndex} style={[styles.dot, dotIndex === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: palette.paper['100'],
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
  },
  topRow: {
    position: 'absolute',
    right: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
    ...shadows['1'],
  },
  pressed: {
    opacity: 0.82,
  },
  counter: {
    ...typography.caption1,
    color: colors.text,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  dots: {
    position: 'absolute',
    right: 0,
    bottom: 12,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.62)',
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
  },
  dotActive: {
    width: 16,
    backgroundColor: palette.paper['0'],
  },
});
