import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, typography } from '@/theme/tokens';

type AuthorProfileScreenProps = {
  name?: string;
  initials?: string;
  onBack: () => void;
};

export function AuthorProfileScreen({ name, initials, onBack }: AuthorProfileScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.center}>
        <View style={styles.avatar}>
          <Text maxFontSizeMultiplier={1.2} style={styles.initials}>
            {initials ?? '?'}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.3} style={styles.name}>
          {name ?? 'Профиль автора'}
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
          Профиль автора скоро появится.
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
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.text,
    marginBottom: 6,
  },
  initials: {
    ...typography.title2,
    color: colors.surface,
    fontWeight: '700',
  },
  name: {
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
