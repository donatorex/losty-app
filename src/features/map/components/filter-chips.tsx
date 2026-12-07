import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Chip } from '@/components/ui/chip';
import { formatColorSummary } from '@/features/posts/filters';
import type { FilterGroup, PostFilters } from '@/features/posts/filters';
import { getBreedById } from '@/features/posts/reference';
import { motion, spacing } from '@/theme/tokens';

type FilterChipsProps = {
  filters: PostFilters;
  onPressChip: () => void;
  onClearGroup: (group: FilterGroup) => void;
};

type ChipModel = {
  group: FilterGroup;
  label: string;
  extra?: string;
  accessibilityLabel: string;
  removeAccessibilityLabel: string;
};

const SPECIES_LABEL = { cat: 'Кошки', dog: 'Собаки' } as const;
const SEX_LABEL = { male: 'Мальчик', female: 'Девочка' } as const;

function buildChips(filters: PostFilters): ChipModel[] {
  const chips: ChipModel[] = [];

  if (filters.species !== 'all') {
    const label = SPECIES_LABEL[filters.species];
    chips.push({
      group: 'species',
      label,
      accessibilityLabel: `Вид: ${label}`,
      removeAccessibilityLabel: 'Сбросить вид',
    });
  }

  if (filters.breedId !== null) {
    const breed = getBreedById(filters.breedId);
    if (breed) {
      chips.push({
        group: 'breed',
        label: breed.name,
        accessibilityLabel: `Порода: ${breed.name}`,
        removeAccessibilityLabel: 'Сбросить породу',
      });
    }
  }

  if (filters.colorIds.length > 0) {
    const summary = formatColorSummary(filters.colorIds);
    const match = summary.match(/^(.*) \+(\d+)$/);
    chips.push({
      group: 'colors',
      label: match ? match[1] : summary,
      extra: match ? `+${match[2]}` : undefined,
      accessibilityLabel: `Окрас: ${summary}`,
      removeAccessibilityLabel: 'Сбросить окрас',
    });
  }

  if (filters.sex !== 'all') {
    const label = SEX_LABEL[filters.sex];
    chips.push({
      group: 'sex',
      label,
      accessibilityLabel: `Пол: ${label}`,
      removeAccessibilityLabel: 'Сбросить пол',
    });
  }

  return chips;
}

export function FilterChips({ filters, onPressChip, onClearGroup }: FilterChipsProps) {
  const reducedMotion = useReducedMotion();
  const chips = buildChips(filters);
  if (chips.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.content}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {chips.map((chip) => (
          <Animated.View
            key={chip.group}
            entering={reducedMotion ? undefined : FadeIn.duration(motion.base)}
          >
            <Chip
              accessibilityLabel={chip.accessibilityLabel}
              extra={chip.extra}
              label={chip.label}
              onPress={onPressChip}
              onRemove={() => onClearGroup(chip.group)}
              removeAccessibilityLabel={chip.removeAccessibilityLabel}
              selected
            />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginTop: spacing.sm,
  },
  content: {
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.lg,
  },
});
