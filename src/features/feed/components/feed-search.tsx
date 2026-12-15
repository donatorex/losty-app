import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { palette, radii, spacing } from '@/theme/tokens';

type FeedSearchProps = {
  value: string;
  onChangeText: (value: string) => void;
  onClear: () => void;
};

export function FeedSearch({ value, onChangeText, onClear }: FeedSearchProps) {
  return (
    <View style={styles.field}>
      <SymbolView name="magnifyingglass" size={17} tintColor={palette.ink['400']} />

      <TextInput
        accessibilityLabel="Поиск по объявлениям"
        autoCapitalize="none"
        autoCorrect={false}
        maxFontSizeMultiplier={1.4}
        onChangeText={onChangeText}
        placeholder="Кличка, порода, окрас…"
        placeholderTextColor={palette.ink['400']}
        returnKeyType="search"
        style={styles.input}
        value={value}
      />

      {value ? (
        <Pressable
          accessibilityLabel="Очистить поиск"
          accessibilityRole="button"
          hitSlop={10}
          onPress={onClear}
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
        >
          <SymbolView
            name="xmark.circle.fill"
            size={16}
            tintColor={palette.ink['600']}
            weight="semibold"
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
    borderWidth: 1,
    borderColor: palette.paper.line,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    fontSize: 14,
    lineHeight: 18,
    color: palette.ink['900'],
  },
  clear: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.paper['200'],
  },
  pressed: {
    opacity: 0.6,
  },
});
