import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  getAlphabeticalBreedSections,
  getPopularBreeds,
  normalizeBreedQuery,
  searchBreeds,
} from '@/features/posts/reference';
import type { Breed, Species } from '@/features/posts/reference';
import { palette, radii, spacing, typography } from '@/theme/tokens';

type BreedPickerProps = {
  species: Species;
  selectedBreedId: number | null;
  onSelect: (breedId: number | null) => void;
  onBack: () => void;
  showAnyOption?: boolean;
  noneOptionLabel?: string;
  backAccessibilityLabel?: string;
};

const POPULAR_TITLE = 'Популярные';

type PickerBreed = Breed & { rowKey: string; isNone?: boolean };
type PickerSection = { title: string; data: PickerBreed[] };

export function BreedPicker({
  species,
  selectedBreedId,
  onSelect,
  onBack,
  showAnyOption = true,
  noneOptionLabel,
  backAccessibilityLabel = 'Назад к фильтрам',
}: BreedPickerProps) {
  const [query, setQuery] = useState('');
  const searching = normalizeBreedQuery(query).length > 0;

  const sections = useMemo<PickerSection[]>(() => {
    if (searching) {
      return [
        {
          title: '',
          data: searchBreeds(species, query).map((breed) => ({
            ...breed,
            rowKey: `search-${breed.id}`,
          })),
        },
      ];
    }

    const noneRow: PickerBreed[] = noneOptionLabel
      ? [
          {
            id: -1,
            species,
            name: noneOptionLabel,
            sort: -1,
            isMixed: false,
            isActive: true,
            rowKey: 'none-option',
            isNone: true,
          },
        ]
      : [];
    const popular: PickerBreed[] = [
      ...noneRow,
      ...getPopularBreeds(species).map((breed) => ({
        ...breed,
        rowKey: `popular-${breed.id}`,
      })),
    ];
    const alphabetical = getAlphabeticalBreedSections(species).map((section) => ({
      title: section.title,
      data: section.data.map((breed) => ({
        ...breed,
        rowKey: `alpha-${breed.id}`,
      })),
    }));

    return [{ title: POPULAR_TITLE, data: popular }, ...alphabetical];
  }, [noneOptionLabel, query, searching, species]);

  const renderBreedRow = (breed: PickerBreed, selected: boolean) => (
    <Pressable
      accessibilityLabel={breed.name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => (breed.isNone ? onSelect(null) : onSelect(breed.id))}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
        style={[
          styles.rowText,
          breed.isNone && styles.rowTextMuted,
          selected && styles.rowTextSelected,
        ]}
      >
        {breed.name}
      </Text>
      {selected ? (
        <SymbolView name="checkmark" size={18} tintColor={palette.brand['500']} weight="semibold" />
      ) : null}
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={backAccessibilityLabel}
          accessibilityRole="button"
          hitSlop={8}
          onPress={onBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <SymbolView
            name="chevron.left"
            size={18}
            tintColor={palette.ink['900']}
            weight="semibold"
          />
        </Pressable>
        <Text maxFontSizeMultiplier={1.4} style={styles.title}>
          Порода
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchField}>
        <SymbolView name="magnifyingglass" size={16} tintColor={palette.ink['400']} />
        <TextInput
          accessibilityLabel="Поиск породы"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={false}
          maxFontSizeMultiplier={1.4}
          onChangeText={setQuery}
          placeholder="Поиск породы"
          placeholderTextColor={palette.ink['400']}
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityLabel="Очистить поиск"
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => setQuery('')}
          >
            <SymbolView name="xmark" size={14} tintColor={palette.ink['400']} weight="semibold" />
          </Pressable>
        ) : null}
      </View>

      <SectionList
        contentContainerStyle={styles.listContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.rowKey}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text maxFontSizeMultiplier={1.4} style={styles.emptyText}>
              Порода не найдена
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setQuery('')}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text maxFontSizeMultiplier={1.4} style={styles.emptyAction}>
                Сбросить поиск
              </Text>
            </Pressable>
          </View>
        }
        ListHeaderComponent={
          searching || !showAnyOption ? undefined : (
            <Pressable
              accessibilityLabel="Любая порода"
              accessibilityRole="button"
              accessibilityState={{ selected: selectedBreedId === null }}
              onPress={() => onSelect(null)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Text
                maxFontSizeMultiplier={1.4}
                numberOfLines={1}
                style={[styles.rowText, styles.rowTextMuted]}
              >
                Любая порода
              </Text>
              {selectedBreedId === null ? (
                <SymbolView
                  name="checkmark"
                  size={18}
                  tintColor={palette.brand['500']}
                  weight="semibold"
                />
              ) : null}
            </Pressable>
          )
        }
        renderItem={({ item }) =>
          renderBreedRow(item, item.isNone ? selectedBreedId === null : item.id === selectedBreedId)
        }
        renderSectionHeader={({ section }) => {
          if (!section.title) return null;
          if (section.title === POPULAR_TITLE) {
            return (
              <Text maxFontSizeMultiplier={1.4} style={styles.groupLabel}>
                {POPULAR_TITLE}
              </Text>
            );
          }
          return (
            <Text maxFontSizeMultiplier={1.4} style={styles.letter}>
              {section.title}
            </Text>
          );
        }}
        sections={sections}
        stickySectionHeadersEnabled={false}
        style={styles.list}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
  },
  title: {
    ...typography.headline,
    flex: 1,
    color: palette.ink['900'],
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: palette.paper['100'],
  },
  searchInput: {
    ...typography.subhead,
    flex: 1,
    minHeight: 40,
    paddingVertical: 0,
    color: palette.ink['900'],
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  list: {
    flex: 1,
    minHeight: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    borderBottomWidth: 1,
    borderBottomColor: palette.paper['100'],
  },
  pressed: {
    opacity: 0.6,
  },
  rowText: {
    ...typography.body,
    flex: 1,
    color: palette.ink['900'],
  },
  rowTextSelected: {
    fontWeight: '600',
  },
  rowTextMuted: {
    color: palette.ink['600'],
  },
  groupLabel: {
    ...typography.caption2,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    color: palette.ink['400'],
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  letter: {
    ...typography.caption2,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    color: palette.ink['400'],
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  emptyText: {
    ...typography.body,
    color: palette.ink['600'],
  },
  emptyAction: {
    ...typography.subhead,
    color: palette.brand['500'],
    fontWeight: '600',
  },
});
