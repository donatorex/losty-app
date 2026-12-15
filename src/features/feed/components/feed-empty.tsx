import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, radii, spacing, typography } from '@/theme/tokens';

type FeedEmptyProps = {
  filtered: boolean;
  onReset: () => void;
};

export function FeedEmpty({ filtered, onReset }: FeedEmptyProps) {
  return (
    <View style={styles.root}>
      <View style={styles.icon}>
        <SymbolView name="magnifyingglass" size={28} tintColor={palette.ink['400']} />
      </View>

      <Text maxFontSizeMultiplier={1.4} style={styles.title}>
        {filtered ? 'Ничего не нашлось' : 'Пока нет объявлений'}
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={styles.text}>
        {filtered
          ? 'Попробуйте изменить запрос или сбросить фильтры.'
          : 'Здесь появятся объявления о потерянных и найденных животных.'}
      </Text>

      {filtered ? (
        <Pressable
          accessibilityLabel="Сбросить всё"
          accessibilityRole="button"
          onPress={onReset}
          style={({ pressed }) => [styles.reset, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.4} style={styles.resetLabel}>
            Сбросить всё
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: 36,
    paddingBottom: 30,
  },
  icon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderRadius: 20,
    backgroundColor: palette.paper['100'],
  },
  title: {
    ...typography.headline,
    color: palette.ink['900'],
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    maxWidth: 250,
    marginTop: 6,
    fontSize: 13.5,
    lineHeight: 19,
    color: palette.ink['600'],
    textAlign: 'center',
  },
  reset: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: spacing.md,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    backgroundColor: palette.brand['500'],
  },
  resetLabel: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '700',
    color: palette.ink['900'],
  },
  pressed: {
    opacity: 0.8,
  },
});
