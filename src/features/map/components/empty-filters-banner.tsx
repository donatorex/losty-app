import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, radii, shadows, spacing, typography } from '@/theme/tokens';

type EmptyFiltersBannerProps = {
  onReset: () => void;
};

export function EmptyFiltersBanner({ onReset }: EmptyFiltersBannerProps) {
  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View style={styles.banner}>
        <Text maxFontSizeMultiplier={1.4} style={styles.text}>
          Нет объявлений по фильтрам
        </Text>
        <Pressable
          accessibilityLabel="Сбросить фильтры"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onReset}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.4} style={styles.actionText}>
            Сбросить фильтры
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    alignItems: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: palette.paper['0'],
    borderWidth: 1,
    borderColor: palette.paper.line,
    ...shadows['2'],
  },
  text: {
    ...typography.subhead,
    flexShrink: 1,
    color: palette.ink['900'],
  },
  action: {
    flexShrink: 0,
    paddingVertical: spacing.xs,
  },
  actionText: {
    ...typography.footnote,
    color: palette.brand['500'],
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
