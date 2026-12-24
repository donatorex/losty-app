import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, palette, radii } from '@/theme/tokens';

type WizardFooterProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function WizardFooter({ label, onPress, disabled = false }: WizardFooterProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 20 }]} testID="wizard-footer">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          pressed && !disabled && styles.buttonPressed,
          disabled && styles.buttonDisabled,
        ]}
        testID="wizard-footer-button"
      >
        <Text maxFontSizeMultiplier={1.3} style={styles.label}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexShrink: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
  },
  button: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  buttonPressed: {
    backgroundColor: colors.brandPressed,
  },
  buttonDisabled: {
    opacity: 0.72,
  },
  label: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.16,
    color: colors.text,
  },
});
