import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

type FieldErrorProps = {
  message: string;
};

export function FieldError({ message }: FieldErrorProps) {
  return (
    <View accessibilityRole="alert" style={styles.root} testID="field-error">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.icon}
      >
        <SymbolView
          accessible={false}
          name="exclamationmark.circle"
          size={15}
          tintColor={colors.danger}
          weight="semibold"
        />
      </View>
      <Text maxFontSizeMultiplier={1.4} style={styles.text}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 9,
    paddingHorizontal: 2,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
    color: colors.danger,
  },
});
