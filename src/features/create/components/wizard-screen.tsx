import type { ReactNode, RefObject } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from 'react-native-keyboard-controller';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';

import { WizardFooter } from './wizard-footer';
import { WizardHeader } from './wizard-header';

const FOOTER_BUTTON_HEIGHT = 52;
const FOOTER_TOP_PADDING = 12;
const FOOTER_BOTTOM_PADDING = 20;
const FOOTER_ABOVE_KEYBOARD_GAP = 8;
const FOOTER_HEIGHT = FOOTER_TOP_PADDING + FOOTER_BUTTON_HEIGHT + FOOTER_BOTTOM_PADDING + 1;
const FOOTER_ABOVE_KEYBOARD_HEIGHT =
  FOOTER_TOP_PADDING + FOOTER_BUTTON_HEIGHT + FOOTER_ABOVE_KEYBOARD_GAP + 1;
const KEYBOARD_FIELD_CLEARANCE = 64;

type WizardStepIntroProps = {
  title: string;
  subtitle: string;
};

export function WizardStepIntro({ title, subtitle }: WizardStepIntroProps) {
  return (
    <View style={styles.intro}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.introTitle}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={styles.introSubtitle}>
        {subtitle}
      </Text>
    </View>
  );
}

type WizardScreenProps = {
  title: string;
  stepCount: number;
  stepIndex: number;
  onBack: () => void;
  onClose: () => void;
  scrollRef: RefObject<KeyboardAwareScrollViewRef | null>;
  footerLabel?: string;
  onFooterPress?: () => void;
  footerDisabled?: boolean;
  centerContent?: boolean;
  footerAboveKeyboard?: boolean;
  bare?: boolean;
  children: ReactNode;
};

export function WizardScreen({
  title,
  stepCount,
  stepIndex,
  onBack,
  onClose,
  scrollRef,
  footerLabel,
  onFooterPress,
  footerDisabled,
  centerContent = false,
  footerAboveKeyboard = false,
  bare = false,
  children,
}: WizardScreenProps) {
  const insets = useSafeAreaInsets();
  const showFooter = Boolean(footerLabel && onFooterPress);
  const footerInFlow = showFooter && footerAboveKeyboard;

  if (bare) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <WizardHeader
          onBack={onBack}
          onClose={onClose}
          stepCount={stepCount}
          stepIndex={stepIndex}
          title={title}
        />
        <View style={styles.bareContent}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <WizardHeader
        onBack={onBack}
        onClose={onClose}
        stepCount={stepCount}
        stepIndex={stepIndex}
        title={title}
      />
      <View style={styles.body}>
        {centerContent ? (
          <Pressable
            accessible={false}
            onPress={Keyboard.dismiss}
            style={styles.centeredScreen}
            testID="wizard-keyboard-dismiss"
          >
            <KeyboardAvoidingView
              automaticOffset
              behavior="padding"
              style={styles.centeredKeyboard}
              testID="wizard-centered"
            >
              <View style={styles.centeredContent} testID="wizard-centered-content">
                {children}
              </View>
            </KeyboardAvoidingView>
          </Pressable>
        ) : (
          <KeyboardAwareScrollView
            ref={scrollRef}
            bottomOffset={
              KEYBOARD_FIELD_CLEARANCE + (footerInFlow ? FOOTER_ABOVE_KEYBOARD_HEIGHT : 0)
            }
            contentContainerStyle={[
              styles.content,
              showFooter && !footerInFlow && { paddingBottom: 24 + FOOTER_HEIGHT + insets.bottom },
            ]}
            keyboardDismissMode="none"
            keyboardShouldPersistTaps="handled"
            mode="insets"
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            testID="wizard-scroll"
          >
            {children}
          </KeyboardAwareScrollView>
        )}
        {footerInFlow ? (
          <KeyboardStickyView
            offset={{
              closed: 0,
              opened: insets.bottom + FOOTER_BOTTOM_PADDING - FOOTER_ABOVE_KEYBOARD_GAP,
            }}
            testID="wizard-footer-sticky"
          >
            <WizardFooter disabled={footerDisabled} label={footerLabel!} onPress={onFooterPress!} />
          </KeyboardStickyView>
        ) : null}
      </View>
      {showFooter && !footerAboveKeyboard ? (
        <View style={styles.footerLayer} testID="wizard-footer-layer">
          <WizardFooter disabled={footerDisabled} label={footerLabel!} onPress={onFooterPress!} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    flex: 1,
  },
  bareContent: {
    flex: 1,
    minHeight: 0,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  centeredScreen: {
    flex: 1,
  },
  centeredKeyboard: {
    flex: 1,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
  },
  footerLayer: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
  },
  intro: {
    marginBottom: 20,
  },
  introTitle: {
    fontSize: 30,
    lineHeight: 35,
    fontWeight: '700',
    letterSpacing: -0.9,
    color: colors.text,
  },
  introSubtitle: {
    marginTop: 8,
    maxWidth: 320,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
});
