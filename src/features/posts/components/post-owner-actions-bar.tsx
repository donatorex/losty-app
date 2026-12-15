import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, palette, radii, typography } from '@/theme/tokens';

export const OWNER_ACTIONS_BAR_HEIGHT = 60;

type PostOwnerActionsBarProps = {
  onEdit?: () => void;
  onShowOnMap?: () => void;
  onDelete: () => void;
};

export function PostOwnerActionsBar({ onEdit, onShowOnMap, onDelete }: PostOwnerActionsBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Редактировать объявление"
          accessibilityRole="button"
          onPress={onEdit}
          style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
        >
          <SymbolView name="pencil" size={18} tintColor={colors.text} weight="semibold" />
          <Text maxFontSizeMultiplier={1.3} style={styles.primaryText}>
            Редактировать
          </Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Показать на карте"
          accessibilityRole="button"
          onPress={onShowOnMap}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
        >
          <SymbolView name="map" size={20} tintColor={colors.text} weight="semibold" />
        </Pressable>

        <Pressable
          accessibilityLabel="Удалить объявление"
          accessibilityRole="button"
          onPress={onDelete}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
        >
          <SymbolView name="trash" size={20} tintColor={colors.text} weight="semibold" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
    paddingTop: 10,
    paddingHorizontal: 15,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
    shadowColor: '#201a10',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 7,
  },
  primary: {
    flex: 1,
    height: 50,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.brand,
  },
  primaryPressed: {
    backgroundColor: colors.brandPressed,
  },
  primaryText: {
    ...typography.callout,
    color: colors.text,
    fontWeight: '700',
  },
  iconButton: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.paper.line,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  iconButtonPressed: {
    backgroundColor: palette.paper['50'],
  },
});
