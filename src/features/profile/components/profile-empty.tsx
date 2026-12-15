import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, palette, typography } from '@/theme/tokens';

type ProfileEmptyProps = {
  isOwner: boolean;
  onCreate?: () => void;
};

export function ProfileEmpty({ isOwner, onCreate }: ProfileEmptyProps) {
  return (
    <View style={styles.root}>
      <View style={styles.icon}>
        <SymbolView
          accessible={false}
          name="pawprint"
          size={29}
          tintColor={palette.ink['400']}
          weight="regular"
        />
      </View>
      <Text maxFontSizeMultiplier={1.3} style={styles.title}>
        {isOwner ? 'Пока нет объявлений' : 'У автора пока нет объявлений'}
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={styles.text}>
        {isOwner
          ? 'Здесь появятся ваши объявления — пропавшие и найденные животные.'
          : 'Здесь появятся объявления автора.'}
      </Text>
      {isOwner && onCreate ? (
        <Pressable
          accessibilityLabel="Создать объявление"
          accessibilityRole="button"
          onPress={onCreate}
          style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.ctaText}>
            Создать объявление
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 34,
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
    color: colors.text,
    textAlign: 'center',
  },
  text: {
    ...typography.footnote,
    maxWidth: 255,
    marginTop: 6,
    color: colors.textMuted,
    textAlign: 'center',
  },
  cta: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.brand,
  },
  ctaPressed: {
    backgroundColor: colors.brandPressed,
  },
  ctaText: {
    ...typography.footnote,
    color: colors.text,
    fontWeight: '800',
  },
});
