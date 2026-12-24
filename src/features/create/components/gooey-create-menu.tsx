import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { HostInstance } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { computeGooeyLayout, computePillMotion, FAB_DROP } from '@/features/create/gooey-layout';
import { useCreateMenuStore } from '@/stores/create-menu';
import { useMapUiStore } from '@/stores/map-ui';
import { easeOut, easeSheet } from '@/theme/easing';
import { colors, motion, palette, radii, shadows, typography } from '@/theme/tokens';
import { FoundPetIcon, LostPetIcon } from './create-action-icons';

const ABSOLUTE_FILL = {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
} as const;

const PILL_STAGGER_MS = 40;

const ACTIONS = [
  {
    key: 'lost',
    label: 'Потерял',
    accessibilityLabel: 'Потерял питомца — добавить объявление о пропаже',
    Icon: LostPetIcon,
  },
  {
    key: 'found',
    label: 'Нашёл',
    accessibilityLabel: 'Нашёл питомца — сообщить о находке',
    Icon: FoundPetIcon,
  },
] as const;

export function getFabPressStyle(pressed: boolean, reducedMotion: boolean) {
  if (!pressed) return undefined;
  return reducedMotion ? styles.fabPressedReduced : styles.fabPressed;
}

export function GooeyCreateMenu() {
  const { width: screenWidth } = useWindowDimensions();
  const open = useCreateMenuStore((state) => state.open);
  const anchor = useCreateMenuStore((state) => state.anchor);
  const closeMenu = useCreateMenuStore((state) => state.closeMenu);
  const cardVisible = useMapUiStore((state) => state.selectedId !== null);
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(open);
  const mountedRef = useRef(open);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstActionRef = useRef<HostInstance>(null);
  const fabRef = useRef<HostInstance>(null);
  const wasOpen = useRef(open);

  const layout = anchor ? computeGooeyLayout({ screenWidth, anchor }) : null;
  const lostMotion = anchor && layout ? computePillMotion(anchor, layout.lost) : null;
  const foundMotion = anchor && layout ? computePillMotion(anchor, layout.found) : null;

  const pill1 = useSharedValue(0);
  const pill2 = useSharedValue(0);
  const fabRotation = useSharedValue(0);
  const fabTranslateY = useSharedValue(cardVisible ? FAB_DROP : 0);

  const lostOffsetX = lostMotion?.offsetX ?? 0;
  const lostOffsetY = lostMotion?.offsetY ?? 0;
  const lostScale = lostMotion?.scale ?? 1;
  const foundOffsetX = foundMotion?.offsetX ?? 0;
  const foundOffsetY = foundMotion?.offsetY ?? 0;
  const foundScale = foundMotion?.scale ?? 1;

  const lostStartStyle = {
    transform: [{ translateX: lostOffsetX }, { translateY: lostOffsetY }, { scale: lostScale }],
  };
  const foundStartStyle = {
    transform: [{ translateX: foundOffsetX }, { translateY: foundOffsetY }, { scale: foundScale }],
  };

  const pill1Style = useAnimatedStyle(() => {
    const progress = pill1.get();

    return {
      transform: [
        { translateX: lostOffsetX * (1 - progress) },
        { translateY: lostOffsetY * (1 - progress) },
        { scale: lostScale + (1 - lostScale) * progress },
      ],
    };
  });

  const pill2Style = useAnimatedStyle(() => {
    const progress = pill2.get();

    return {
      transform: [
        { translateX: foundOffsetX * (1 - progress) },
        { translateY: foundOffsetY * (1 - progress) },
        { scale: foundScale + (1 - foundScale) * progress },
      ],
    };
  });

  const fabPlusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${fabRotation.get()}deg` }],
  }));

  const fabDropStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: fabTranslateY.get() }],
  }));

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  useEffect(() => {
    const target = open ? 45 : 0;
    fabRotation.set(
      reducedMotion ? target : withTiming(target, { duration: motion.base, easing: easeOut }),
    );
  }, [fabRotation, open, reducedMotion]);

  useEffect(() => {
    const target = cardVisible ? FAB_DROP : 0;
    fabTranslateY.set(
      reducedMotion ? target : withTiming(target, { duration: motion.sheet, easing: easeSheet }),
    );
  }, [cardVisible, fabTranslateY, reducedMotion]);

  useEffect(() => {
    if (!anchor) return;

    if (open) {
      const wasClosing = closingRef.current;
      closingRef.current = false;
      clearCloseTimer();

      if (!mountedRef.current) {
        mountedRef.current = true;
        setMounted(true);
      }

      if (reducedMotion) {
        pill1.set(1);
        pill2.set(1);
        return;
      }

      pill1.set(withTiming(1, { duration: motion.sheet, easing: easeOut }));
      pill2.set(
        withDelay(
          wasClosing ? 0 : PILL_STAGGER_MS,
          withTiming(1, {
            duration: wasClosing ? motion.sheet : motion.sheet - PILL_STAGGER_MS,
            easing: easeOut,
          }),
        ),
      );
      return;
    }

    if (!mountedRef.current) return;

    clearCloseTimer();

    if (reducedMotion) {
      pill1.set(0);
      pill2.set(0);
      closingRef.current = false;
      mountedRef.current = false;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }

    closingRef.current = true;
    pill1.set(withTiming(0, { duration: motion.base, easing: easeOut }));
    pill2.set(withTiming(0, { duration: motion.base, easing: easeOut }));

    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      closingRef.current = false;
      mountedRef.current = false;
      pill1.set(0);
      pill2.set(0);
      setMounted(false);
    }, motion.base);
  }, [anchor, clearCloseTimer, open, pill1, pill2, reducedMotion]);

  const menuVisible = mounted || open;

  useEffect(() => {
    if (!open || !menuVisible || !anchor) return;
    if (firstActionRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(firstActionRef.current, 'focus');
    }
  }, [anchor, menuVisible, open]);

  useEffect(() => {
    if (wasOpen.current && !open && fabRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(fabRef.current, 'focus');
    }
    wasOpen.current = open;
  }, [open]);

  const handleLostPress = useCallback(() => {
    closeMenu();
    router.push('/create/lost');
  }, [closeMenu]);

  const handleFoundPress = useCallback(() => {
    closeMenu();
    router.push('/create/found');
  }, [closeMenu]);

  const handleFabPress = useCallback(() => {
    const menu = useCreateMenuStore.getState();
    if (!menu.anchor) return;
    if (menu.open) {
      menu.closeMenu();
      return;
    }
    menu.openMenu(menu.anchor);
  }, []);

  if (!anchor || !layout) return null;

  const overlayPlusStyle = reducedMotion
    ? { transform: [{ rotate: `${open ? 45 : 0}deg` }] }
    : fabPlusStyle;

  return (
    <View
      accessibilityViewIsModal={open}
      onAccessibilityEscape={closeMenu}
      pointerEvents="box-none"
      style={styles.root}
      testID={menuVisible ? 'gooey-create-menu' : 'gooey-fab-layer'}
    >
      <View
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        pointerEvents={open ? 'box-none' : 'none'}
        style={[styles.actions, { opacity: menuVisible ? 1 : 0 }]}
      >
        {ACTIONS.map((action, index) => {
          const rect = layout[action.key];
          const Icon = action.Icon;
          const revealStyle = index === 0 ? pill1Style : pill2Style;
          const startStyle = index === 0 ? lostStartStyle : foundStartStyle;

          return (
            <Animated.View
              key={action.key}
              style={[
                styles.pillSlot,
                { left: rect.x, top: rect.y, width: rect.width, height: rect.height },
                reducedMotion ? null : startStyle,
                reducedMotion ? null : revealStyle,
              ]}
              testID={`gooey-pill-${action.key}`}
            >
              <Pressable
                ref={index === 0 ? firstActionRef : undefined}
                accessibilityLabel={action.accessibilityLabel}
                accessibilityRole="button"
                onPress={action.key === 'lost' ? handleLostPress : handleFoundPress}
                style={({ pressed }) => [
                  styles.pill,
                  pressed && !reducedMotion && styles.pillPressed,
                ]}
              >
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={styles.chip}
                >
                  <Icon />
                </View>
                <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.label}>
                  {action.label}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <Animated.View
        style={[
          styles.fabSlot,
          { left: anchor.x, top: anchor.y, width: anchor.width, height: anchor.height },
          fabDropStyle,
        ]}
      >
        <Pressable
          ref={fabRef}
          accessibilityLabel="Создать"
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={handleFabPress}
          style={({ pressed }) => [styles.fab, getFabPressStyle(pressed, reducedMotion)]}
          testID="gooey-fab"
        >
          <Animated.View style={[styles.fabPlus, overlayPlusStyle]}>
            <SymbolView accessible={false} name="plus" size={22} tintColor={colors.overlay} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...ABSOLUTE_FILL,
    zIndex: 100,
    elevation: 100,
  },
  actions: {
    ...ABSOLUTE_FILL,
    zIndex: 2,
  },
  pillSlot: {
    position: 'absolute',
  },
  pill: {
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    backgroundColor: palette.ink['900'],
    ...shadows['2'],
  },
  pillPressed: {
    transform: [{ scale: 0.97 }],
  },
  chip: {
    width: 28,
    height: 28,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  label: {
    ...typography.subhead,
    flexShrink: 1,
    color: colors.overlay,
    fontWeight: '600',
    letterSpacing: -0.15,
  },
  fabSlot: {
    position: 'absolute',
    zIndex: 3,
  },
  fab: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.text,
  },
  fabPressed: {
    transform: [{ scale: 0.97 }],
  },
  fabPressedReduced: {
    opacity: 0.8,
  },
  fabPlus: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
