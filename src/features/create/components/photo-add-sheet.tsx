import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, palette, radii } from '@/theme/tokens';

import { WizardSheet } from './wizard-sheet';

type PhotoAddSheetProps = {
  visible: boolean;
  onClose: () => void;
  onTakePhoto: () => void;
  onPickGallery: () => void;
  onHidden?: () => void;
};

type ActionRowProps = {
  icon: 'camera' | 'photo.on.rectangle';
  label: string;
  onPress: () => void;
  testID: string;
};

function ActionRow({ icon, label, onPress, testID }: ActionRowProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      testID={testID}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.iconCircle}
      >
        <SymbolView
          accessible={false}
          name={icon}
          size={19}
          tintColor={colors.text}
          weight="semibold"
        />
      </View>
      <Text maxFontSizeMultiplier={1.4} style={styles.rowText}>
        {label}
      </Text>
    </Pressable>
  );
}

export function PhotoAddSheet({
  visible,
  onClose,
  onTakePhoto,
  onPickGallery,
  onHidden,
}: PhotoAddSheetProps) {
  return (
    <WizardSheet onClose={onClose} onHidden={onHidden} testID="photo-add-sheet" visible={visible}>
      <View style={styles.rows}>
        <ActionRow
          icon="camera"
          label="Сфотографировать"
          onPress={onTakePhoto}
          testID="photo-add-camera"
        />
        <ActionRow
          icon="photo.on.rectangle"
          label="Выбрать из галереи"
          onPress={onPickGallery}
          testID="photo-add-gallery"
        />
      </View>
    </WizardSheet>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: 8,
  },
  row: {
    width: '100%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: palette.paper['50'],
  },
  rowPressed: {
    opacity: 0.86,
  },
  iconCircle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowText: {
    flexShrink: 1,
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.text,
  },
});
