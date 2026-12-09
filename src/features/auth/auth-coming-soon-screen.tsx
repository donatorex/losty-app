import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, palette, radii, typography } from '@/theme/tokens';

export type AuthMode = 'login' | 'register';

type AuthComingSoonScreenProps = {
  mode: AuthMode;
  onBack: () => void;
};

export function AuthComingSoonScreen({ mode, onBack }: AuthComingSoonScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.center}>
        <View style={styles.icon}>
          <SymbolView
            accessible={false}
            name="lock"
            size={28}
            tintColor={colors.text}
            weight="semibold"
          />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
          Авторизация скоро появится.
        </Text>
      </View>

      <Pressable
        accessibilityLabel="Вернуться к объявлению"
        accessibilityRole="button"
        onPress={onBack}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text maxFontSizeMultiplier={1.3} style={styles.buttonText}>
          Вернуться к объявлению
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  icon: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
    marginBottom: 6,
  },
  title: {
    ...typography.title2,
    color: colors.text,
    textAlign: 'center',
  },
  hint: {
    ...typography.subhead,
    color: colors.textMuted,
    textAlign: 'center',
  },
  button: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  buttonText: {
    ...typography.callout,
    color: colors.text,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
