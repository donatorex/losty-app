import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, palette, radii } from '@/theme/tokens';

type WizardHeaderProps = {
  title: string;
  stepCount: number;
  stepIndex: number;
  onBack: () => void;
  onClose: () => void;
};

export function WizardHeader({ title, stepCount, stepIndex, onBack, onClose }: WizardHeaderProps) {
  const isFirst = stepIndex === 0;
  const segments = Array.from({ length: stepCount }, (_, index) => index);

  return (
    <View style={styles.root} testID="wizard-header">
      <View style={styles.topbar}>
        {isFirst ? (
          <Pressable
            accessibilityLabel="Закрыть"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onClose}
            style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
            testID="wizard-close-button"
          >
            <SymbolView
              accessible={false}
              name="xmark"
              size={20}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="Назад"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onBack}
            style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
            testID="wizard-back-button"
          >
            <SymbolView
              accessible={false}
              name="chevron.left"
              size={20}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
        )}

        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={styles.title}
          testID="wizard-header-title"
        >
          {title}
        </Text>

        {isFirst ? (
          <View style={styles.spacer} testID="wizard-header-spacer" />
        ) : (
          <Pressable
            accessibilityLabel="Закрыть"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onClose}
            style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
            testID="wizard-close-button"
          >
            <SymbolView
              accessible={false}
              name="xmark"
              size={20}
              tintColor={colors.text}
              weight="semibold"
            />
          </Pressable>
        )}
      </View>

      <View style={styles.progressRow}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.progress}
          testID="wizard-progress"
        >
          {segments.map((segment) => {
            const active = segment <= stepIndex;

            return (
              <View
                key={segment}
                style={[styles.segment, active ? styles.segmentActive : null]}
                testID={`wizard-progress-segment-${segment}`}
              />
            );
          })}
        </View>
        <Text maxFontSizeMultiplier={1.3} style={styles.count} testID="wizard-progress-count">
          {`${stepIndex + 1} / ${stepCount}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexShrink: 0,
  },
  topbar: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  navButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  navButtonPressed: {
    backgroundColor: palette.paper['100'],
  },
  spacer: {
    width: 44,
    height: 44,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: -0.24,
    color: colors.text,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  progress: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: palette.paper['200'],
  },
  segmentActive: {
    backgroundColor: colors.brand,
  },
  count: {
    minWidth: 42,
    textAlign: 'right',
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
    color: palette.ink['400'],
    fontVariant: ['tabular-nums'],
  },
});
