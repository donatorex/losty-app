import { StyleSheet, Text, View } from 'react-native';

import type { AnimalColor } from '@/features/posts/reference';
import { getColorById } from '@/features/posts/reference';
import type { PostFact } from '@/features/posts/post-facts';
import { colors, palette, radii, typography } from '@/theme/tokens';

type PostFactsProps = {
  facts: PostFact[];
};

export function PostFacts({ facts }: PostFactsProps) {
  const visibleFacts = facts.filter((fact) =>
    fact.colorIds ? fact.colorIds.some((id) => getColorById(id)) : true,
  );

  if (visibleFacts.length === 0) return null;

  return (
    <View style={styles.list}>
      {visibleFacts.map((fact, index) => {
        const resolvedColors = (fact.colorIds ?? [])
          .map((id) => getColorById(id))
          .filter((color): color is AnimalColor => color !== undefined);
        const isLast = index === visibleFacts.length - 1;

        return (
          <View key={fact.key} style={[styles.row, !isLast && styles.rowBorder]}>
            <Text maxFontSizeMultiplier={1.4} style={styles.label}>
              {fact.label}
            </Text>

            {resolvedColors.length > 0 ? (
              <View style={styles.chips}>
                {resolvedColors.map((color) => (
                  <View key={color.id} style={styles.chip}>
                    <View style={[styles.dot, { backgroundColor: color.hex }]} />
                    <Text maxFontSizeMultiplier={1.4} style={styles.chipText}>
                      {color.name}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text
                maxFontSizeMultiplier={1.4}
                style={[styles.value, fact.mono && styles.mono, fact.accent && styles.accent]}
              >
                {fact.value}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 11,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: palette.paper.line,
  },
  label: {
    ...typography.footnote,
    flexShrink: 0,
    color: colors.textMuted,
  },
  value: {
    ...typography.footnote,
    flex: 1,
    color: colors.text,
    fontWeight: '500',
    textAlign: 'right',
  },
  mono: {
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  accent: {
    color: palette.brand['600'],
    fontWeight: '700',
  },
  chips: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 5,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingRight: 8,
    paddingLeft: 5,
    borderRadius: radii.pill,
    backgroundColor: palette.paper['100'],
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.14)',
  },
  chipText: {
    ...typography.caption1,
    color: colors.text,
    fontWeight: '500',
  },
});
