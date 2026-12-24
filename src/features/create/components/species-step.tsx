import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import FaceCat from '@/assets/faces/face-cat.svg';
import FaceDog from '@/assets/faces/face-dog.svg';
import type { Species } from '@/features/posts/sample-posts';
import { colors, radii } from '@/theme/tokens';

import { WizardStepIntro } from './wizard-screen';

const SPECIES_CARDS: readonly {
  species: Species;
  label: string;
  Face: typeof FaceCat;
  faceWidth: number;
}[] = [
  { species: 'cat', label: 'Кошка', Face: FaceCat, faceWidth: 112 },
  { species: 'dog', label: 'Собака', Face: FaceDog, faceWidth: 124 },
];

type SpeciesStepProps = {
  selected: Species | null;
  onSelect: (species: Species) => void;
  title?: string;
  subtitle?: string;
};

export function SpeciesStep({
  selected,
  onSelect,
  title = 'Кто потерялся?',
  subtitle = 'Выберите, кто у вас пропал.',
}: SpeciesStepProps) {
  return (
    <View testID="species-step">
      <WizardStepIntro title={title} subtitle={subtitle} />
      <View style={styles.grid}>
        {SPECIES_CARDS.map(({ species, label, Face, faceWidth }) => {
          const isSelected = selected === species;

          return (
            <Pressable
              key={species}
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(species)}
              style={({ pressed }) => [
                styles.card,
                isSelected && styles.cardSelected,
                pressed && styles.cardPressed,
              ]}
              testID={`species-card-${species}`}
            >
              {isSelected ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={styles.check}
                  testID={`species-check-${species}`}
                >
                  <SymbolView
                    accessible={false}
                    name="checkmark"
                    size={15}
                    tintColor={colors.text}
                    weight="semibold"
                  />
                </View>
              ) : null}
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={styles.face}
              >
                <Face height={96} width={faceWidth} />
              </View>
              <Text maxFontSizeMultiplier={1.3} style={styles.label}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    minHeight: 208,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  cardPressed: {
    opacity: 0.86,
  },
  check: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
  },
  face: {
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '700',
    letterSpacing: -0.27,
    color: colors.text,
  },
});
