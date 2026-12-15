import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterButton } from '@/features/posts/components/filter-button';
import { FilterChips } from '@/features/posts/components/filter-chips';
import { KindSegmented } from '@/features/posts/components/kind-segmented';
import type { FilterGroup, PostFilters, PostKindFilter } from '@/features/posts/filters';
import { spacing } from '@/theme/tokens';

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

  return (
    <View pointerEvents="box-none" style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <View pointerEvents="box-none" style={styles.row}>
        <KindSegmented onChange={onKindChange} value={kind} />

        <FilterButton activeGroupCount={activeGroupCount} onPress={onOpenSheet} />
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
});
