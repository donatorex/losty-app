import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMapSettingsStore } from '@/stores/map-settings';
import { colors, palette, radii, spacing, typography } from '@/theme/tokens';

type SettingsScreenProps = {
  onBack: () => void;
};

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const mountainsUp = useMapSettingsStore((state) => state.orientation === 'mountains');
  const setMountainsUp = useMapSettingsStore((state) => state.setMountainsUp);

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Назад"
          accessibilityRole="button"
          hitSlop={4}
          onPress={onBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}
          testID="settings-back"
        >
          <SymbolView
            accessible={false}
            name="chevron.left"
            size={18}
            tintColor={colors.text}
            weight="semibold"
          />
        </Pressable>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Настройки
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <Text maxFontSizeMultiplier={1.4} style={styles.groupLabel}>
          Карта
        </Text>
        <Pressable
          accessibilityLabel="Горы сверху"
          accessibilityRole="switch"
          accessibilityState={{ checked: mountainsUp }}
          onPress={() => setMountainsUp(!mountainsUp)}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          testID="mountains-up-row"
        >
          <Text maxFontSizeMultiplier={1.4} style={styles.rowTitle}>
            Горы сверху
          </Text>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
          >
            <Switch
              accessible={false}
              ios_backgroundColor={palette.paper['200']}
              onValueChange={setMountainsUp}
              testID="mountains-up-switch"
              value={mountainsUp}
            />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
  },
  backPressed: {
    opacity: 0.7,
  },
  title: {
    ...typography.headline,
    flex: 1,
    color: colors.text,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  groupLabel: {
    ...typography.footnote,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
    color: palette.ink['400'],
    fontWeight: '600',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
    paddingVertical: 10,
  },
  rowPressed: {
    opacity: 0.6,
  },
  rowTitle: {
    ...typography.headline,
    flexShrink: 1,
    color: colors.text,
  },
});
