import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ColorSwatch } from '@/components/ui/color-swatch';
import { Segmented } from '@/components/ui/segmented';
import {
  countActiveFilterGroups,
  filterPosts,
  formatResultsCount,
  resetSecondaryFilters,
  toggleColor,
} from '@/features/posts/filters';
import type { PostFilters } from '@/features/posts/filters';
import { ANIMAL_COLORS, getBreedById } from '@/features/posts/reference';
import type { PostSummary } from '@/features/posts/sample-posts';
import { easeSheet } from '@/theme/easing';
import { motion, palette, radii, shadows, spacing, typography } from '@/theme/tokens';
import { BreedPicker } from './breed-picker';

const SHEET_TOP_GAP = 100;
const SCRIM_OPACITY = 0.4;
const DISMISS_DISTANCE = 200;
const DISMISS_VELOCITY = 700;

const SPECIES_OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'cat', label: 'Кошки' },
  { value: 'dog', label: 'Собаки' },
] as const;

const SEX_OPTIONS = [
  { value: 'all', label: 'Любой' },
  { value: 'male', label: 'Мальчик' },
  { value: 'female', label: 'Девочка' },
] as const;

type FilterSheetProps = {
  visible: boolean;
  posts: PostSummary[];
  filters: PostFilters;
  onApply: (filters: PostFilters) => void;
  onReset: (filters: PostFilters) => void;
  onClose: () => void;
};

export function FilterSheet({
  visible,
  posts,
  filters,
  onApply,
  onReset,
  onClose,
}: FilterSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const sheetHeight = Math.round(height - (insets.top + SHEET_TOP_GAP));

  const [mounted, setMounted] = useState(visible);
  const [draft, setDraft] = useState<PostFilters>(filters);
  const [showBreed, setShowBreed] = useState(false);
  const wasVisible = useRef(visible);

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  const unmount = useCallback(() => setMounted(false), []);
  const handleClose = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setDraft(filters);
      setShowBreed(false);
    }
    wasVisible.current = visible;
  }, [visible, filters]);

  useEffect(() => {
    if (!mounted) return;

    if (visible) {
      drag.set(0);
      progress.set(
        reducedMotion ? 1 : withTiming(1, { duration: motion.sheet, easing: easeSheet }),
      );
      return;
    }

    if (reducedMotion) {
      progress.set(0);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }

    progress.set(
      withTiming(0, { duration: motion.sheet, easing: easeSheet }, (finished) => {
        if (finished) runOnJS(unmount)();
      }),
    );
  }, [drag, mounted, progress, reducedMotion, unmount, visible]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-8, 8])
        .onUpdate((event) => {
          if (event.translationY > 0) drag.set(event.translationY);
        })
        .onEnd((event) => {
          if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
            runOnJS(handleClose)();
            return;
          }

          drag.set(reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 240, mass: 0.9 }));
        }),
    [drag, handleClose, reducedMotion],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * sheetHeight + drag.get() }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * SCRIM_OPACITY,
  }));

  const resultCount = useMemo(() => filterPosts(posts, draft).length, [draft, posts]);
  const showReset = countActiveFilterGroups(draft) > 0;
  const breedDisabled = draft.species === 'all';
  const breedName =
    draft.breedId !== null ? (getBreedById(draft.breedId)?.name ?? 'Любая') : 'Любая';
  const breedSpecies = draft.species === 'dog' ? 'dog' : 'cat';

  const handleApply = useCallback(() => onApply(draft), [draft, onApply]);
  const handleReset = useCallback(() => {
    const next = resetSecondaryFilters(draft);
    setDraft(next);
    onReset(next);
  }, [draft, onReset]);
  const handleSpeciesChange = useCallback((species: PostFilters['species']) => {
    setDraft((prev) => ({ ...prev, species, breedId: null }));
  }, []);
  const handleSexChange = useCallback((sex: PostFilters['sex']) => {
    setDraft((prev) => ({ ...prev, sex }));
  }, []);
  const handleColorToggle = useCallback((id: number) => {
    setDraft((prev) => ({ ...prev, colorIds: toggleColor(prev.colorIds, id) }));
  }, []);
  const handleBreedSelect = useCallback((breedId: number | null) => {
    setDraft((prev) => ({ ...prev, breedId }));
    setShowBreed(false);
  }, []);

  return (
    <Modal
      animationType="none"
      onRequestClose={handleClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible={mounted}
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessibilityLabel="Закрыть фильтры"
            accessibilityRole="button"
            onPress={handleClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { height: sheetHeight }, sheetStyle]}
        >
          <View style={styles.sheetInner}>
            <GestureDetector gesture={pan}>
              <View>
                <View style={styles.grabber} />
                {showBreed ? null : (
                  <View style={styles.header}>
                    <Text maxFontSizeMultiplier={1.4} style={styles.headerTitle}>
                      Фильтры
                    </Text>
                    {showReset ? (
                      <Pressable
                        accessibilityLabel="Сбросить фильтры"
                        accessibilityRole="button"
                        hitSlop={{ top: 13, bottom: 13, left: 10, right: 10 }}
                        onPress={handleReset}
                        style={({ pressed }) => [
                          styles.headerResetButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text maxFontSizeMultiplier={1.4} style={styles.headerReset}>
                          Сбросить
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                )}
              </View>
            </GestureDetector>

            {showBreed ? (
              <BreedPicker
                onBack={() => setShowBreed(false)}
                onSelect={handleBreedSelect}
                selectedBreedId={draft.breedId}
                species={breedSpecies}
              />
            ) : (
              <>
                <ScrollView
                  contentContainerStyle={styles.body}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  style={styles.scroll}
                >
                  <View style={styles.section}>
                    <Text maxFontSizeMultiplier={1.4} style={styles.sectionTitle}>
                      Вид
                    </Text>
                    <Segmented
                      onChange={handleSpeciesChange}
                      options={SPECIES_OPTIONS}
                      stretch
                      value={draft.species}
                      variant="flat"
                    />
                  </View>

                  <View style={styles.section}>
                    <Text maxFontSizeMultiplier={1.4} style={styles.sectionTitle}>
                      Порода
                    </Text>
                    <Pressable
                      accessibilityLabel={`Порода, выбрано: ${breedName}`}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: breedDisabled }}
                      disabled={breedDisabled}
                      onPress={() => setShowBreed(true)}
                      style={({ pressed }) => [
                        styles.breedRow,
                        breedDisabled && styles.breedRowDisabled,
                        pressed && !breedDisabled && styles.pressed,
                      ]}
                    >
                      <Text
                        maxFontSizeMultiplier={1.4}
                        numberOfLines={1}
                        style={[styles.breedText, breedDisabled && styles.disabledText]}
                      >
                        {breedName}
                      </Text>
                      <SymbolView
                        name="chevron.right"
                        size={16}
                        tintColor={palette.ink['400']}
                        weight="semibold"
                      />
                    </Pressable>
                    {breedDisabled ? (
                      <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
                        Выберите вид, чтобы выбрать породу
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.section}>
                    <Text maxFontSizeMultiplier={1.4} style={styles.sectionTitle}>
                      Окрас
                    </Text>
                    <View style={styles.swatches}>
                      {ANIMAL_COLORS.filter((color) => color.isActive).map((color) => (
                        <ColorSwatch
                          key={color.id}
                          color={color}
                          onPress={() => handleColorToggle(color.id)}
                          selected={draft.colorIds.includes(color.id)}
                          style={styles.swatch}
                        />
                      ))}
                      <Text maxFontSizeMultiplier={1.4} style={styles.hint}>
                        Можно выбрать несколько
                      </Text>
                    </View>
                  </View>

                  <View style={styles.section}>
                    <Text maxFontSizeMultiplier={1.4} style={styles.sectionTitle}>
                      Пол
                    </Text>
                    <Segmented
                      onChange={handleSexChange}
                      options={SEX_OPTIONS}
                      stretch
                      value={draft.sex}
                      variant="flat"
                    />
                  </View>
                </ScrollView>

                <View
                  style={[
                    styles.ctaContainer,
                    { paddingBottom: Math.max(insets.bottom, spacing.md) },
                  ]}
                >
                  {resultCount === 0 ? (
                    <Text maxFontSizeMultiplier={1.4} style={styles.emptyHint}>
                      Ничего не нашлось. Измените фильтры или сбросьте
                    </Text>
                  ) : null}
                  <Pressable
                    accessibilityLabel={formatResultsCount(resultCount)}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: resultCount === 0 }}
                    disabled={resultCount === 0}
                    onPress={handleApply}
                    style={({ pressed }) => [
                      styles.cta,
                      resultCount === 0 && styles.ctaDisabled,
                      pressed && resultCount > 0 && styles.ctaPressed,
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.4}
                      numberOfLines={1}
                      style={[styles.ctaText, resultCount === 0 && styles.ctaTextDisabled]}
                    >
                      {formatResultsCount(resultCount)}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: palette.ink['900'],
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: palette.paper['0'],
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    ...shadows['2'],
  },
  sheetInner: {
    flex: 1,
    backgroundColor: palette.paper['0'],
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    overflow: 'hidden',
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 5,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: radii.pill,
    backgroundColor: palette.paper.line,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    ...typography.title2,
    color: palette.ink['900'],
  },
  headerResetButton: {
    paddingVertical: 0,
    paddingLeft: spacing.sm,
  },
  headerReset: {
    ...typography.footnote,
    color: palette.brand['500'],
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 18,
    paddingBottom: spacing.md,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  section: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.paper.line,
  },
  sectionTitle: {
    ...typography.caption2,
    marginBottom: spacing.sm,
    color: palette.ink['400'],
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  breedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.paper.line,
    borderRadius: radii.sm,
    backgroundColor: palette.paper['0'],
  },
  breedRowDisabled: {
    opacity: 0.5,
    backgroundColor: palette.paper['50'],
  },
  breedText: {
    ...typography.subhead,
    flex: 1,
    color: palette.ink['900'],
    fontWeight: '500',
  },
  disabledText: {
    color: palette.ink['400'],
    fontWeight: '400',
  },
  hint: {
    ...typography.caption1,
    marginTop: spacing.sm,
    color: palette.ink['400'],
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatch: {
    width: '25%',
  },
  ctaContainer: {
    paddingHorizontal: 18,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.paper.line,
    backgroundColor: palette.paper['0'],
  },
  emptyHint: {
    ...typography.footnote,
    marginBottom: spacing.sm,
    color: palette.ink['400'],
    textAlign: 'center',
  },
  cta: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: palette.brand['500'],
  },
  ctaPressed: {
    backgroundColor: palette.brand['600'],
  },
  ctaDisabled: {
    backgroundColor: palette.paper['200'],
  },
  ctaText: {
    ...typography.callout,
    color: palette.ink['900'],
    fontWeight: '700',
  },
  ctaTextDisabled: {
    color: palette.ink['400'],
  },
  pressed: {
    opacity: 0.6,
  },
});
