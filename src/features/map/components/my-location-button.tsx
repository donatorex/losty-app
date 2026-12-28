import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { palette, radii, shadows } from '@/theme/tokens';

export const MY_LOCATION_BUTTON_LABEL = 'Моё местоположение';
export const MY_LOCATION_BUSY_LABEL = 'Определяем местоположение…';
export const MY_LOCATION_BUTTON_HINT = 'Показывает вашу точку и перемещает карту к ней';

type MyLocationButtonProps = {
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function MyLocationButton({
  busy = false,
  disabled = false,
  onPress,
  style,
}: MyLocationButtonProps) {
  const inactive = disabled || busy;

  return (
    <Pressable
      accessibilityHint={busy ? undefined : MY_LOCATION_BUTTON_HINT}
      accessibilityLabel={busy ? MY_LOCATION_BUSY_LABEL : MY_LOCATION_BUTTON_LABEL}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: inactive }}
      disabled={inactive}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        style,
        disabled && !busy && styles.disabled,
        pressed && !inactive && styles.pressed,
      ]}
      testID="my-location-button"
    >
      {busy ? (
        <ActivityIndicator color={palette.ink['900']} size="small" testID="my-location-spinner" />
      ) : (
        <SymbolView
          accessible={false}
          name="location.fill"
          size={20}
          tintColor={palette.ink['900']}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.glass.bg,
    borderWidth: 1,
    borderColor: palette.glass.line,
    ...shadows['1'],
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.5,
  },
});
