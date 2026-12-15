import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FeedSort } from '@/features/feed/feed-sort';
import { FilterChips } from '@/features/posts/components/filter-chips';
import { KindSegmented } from '@/features/posts/components/kind-segmented';
import { pluralizePosts } from '@/features/posts/filters';
import type { FilterGroup, PostFilters, PostKindFilter } from '@/features/posts/filters';
import type { FeedView } from '@/stores/feed-ui';
import { palette, spacing, typography } from '@/theme/tokens';
import { ViewModeToggle } from './view-mode-toggle';

type FeedHeaderProps = {
  filters: PostFilters;
  sort: FeedSort;
  view: FeedView;
  count: number;
  onKindChange: (kind: PostKindFilter) => void;
  onClearGroup: (group: FilterGroup) => void;
  onOpenSheet: () => void;
  onSortChange: (sort: FeedSort) => void;
  onViewChange: (view: FeedView) => void;
};

type SortTabProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function SortTab({ label, selected, onPress }: SortTabProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.sortTab, selected && styles.sortTabSelected]}
    >
      <Text
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
        style={[styles.sortLabel, selected && styles.sortLabelSelected]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function FeedHeader({
  filters,
  sort,
  view,
  count,
  onKindChange,
  onClearGroup,
  onOpenSheet,
  onSortChange,
  onViewChange,
}: FeedHeaderProps) {
  return (
    <View>
      <View style={styles.kindRow}>
        <KindSegmented onChange={onKindChange} value={filters.kind} />
        <ViewModeToggle onChange={onViewChange} value={view} />
      </View>

      <FilterChips filters={filters} onClearGroup={onClearGroup} onPressChip={onOpenSheet} />

      <View style={styles.sortRow}>
        <View style={styles.sortTabs}>
          <SortTab
            label="Сначала новые"
            onPress={() => onSortChange('new')}
            selected={sort === 'new'}
          />
          <SortTab
            label="Ближайшие"
            onPress={() => onSortChange('distance')}
            selected={sort === 'distance'}
          />
        </View>
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.count}>
          {pluralizePosts(count)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kindRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
  },
  sortTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sortTab: {
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  sortTabSelected: {
    borderBottomColor: palette.ink['900'],
  },
  sortLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: palette.ink['400'],
  },
  sortLabelSelected: {
    color: palette.ink['900'],
  },
  count: {
    ...typography.caption2,
    color: palette.ink['400'],
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
