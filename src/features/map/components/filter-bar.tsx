import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Segmented } from '@/components/ui/segmented';
import type { FilterGroup, PostFilters, PostKindFilter } from '@/features/posts/filters';
import { palette, radii, shadows, spacing, typography } from '@/theme/tokens';
import { FilterChips } from './filter-chips';

const KIND_OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'lost', label: 'Пропали', dotColor: palette.status.lost },
  { value: 'found', label: 'Нашли', dotColor: palette.status.found },
] as const;

type FilterBarProps = {
  kind: PostKindFilter;
  filters: PostFilters;
  activeGroupCount: number;
  onKindChange: (kind: PostKindFilter) => void;
  onOpenSheet: () => void;
  onClearGroup: (group: FilterGroup) => void;
};

export function FilterBar({
  kind,
  filters,
  activeGroupCount,
  onKindChange,
  onOpenSheet,
  onClearGroup,
}: FilterBarProps) {
  const insets = useSafeAreaInsets();
  const filterLabel =
    activeGroupCount > 0 ? `Фильтры, активно ${activeGroupCount}` : 'Фильтры, фильтры не выбраны';

  return (
    <View pointerEvents="box-none" style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <View pointerEvents="box-none" style={styles.row}>
        <Segmented onChange={onKindChange} options={KIND_OPTIONS} value={kind} />

        <Pressable
          accessibilityLabel={filterLabel}
          accessibilityRole="button"
          hitSlop={4}
          onPress={onOpenSheet}
          style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}
        >
          <SymbolView name="slider.horizontal.3" size={20} tintColor={palette.ink['900']} />
          {activeGroupCount > 0 ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.badge}
            >
              <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.badgeText}>
                {activeGroupCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <FilterChips filters={filters} onClearGroup={onClearGroup} onPressChip={onOpenSheet} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  filterButton: {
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
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.brand['500'],
    borderWidth: 2,
    borderColor: palette.paper['0'],
    ...shadows['1'],
  },
  badgeText: {
    ...typography.caption2,
    color: palette.ink['900'],
    fontWeight: '800',
  },
});
