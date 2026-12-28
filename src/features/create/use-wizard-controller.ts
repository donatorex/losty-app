import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { Reducer } from 'react';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';

import type { PublishStatus } from '@/features/create/components/publish-status-screen';
import type { LostFieldError, LostFieldErrorField } from '@/features/create/validation';

const HIGHLIGHT_DURATION_MS = 1300;
export const PUBLISH_DURATION_MS = 1400;
export const PUBLISH_ERROR_MESSAGE = 'Не удалось опубликовать объявление. Попробуйте ещё раз.';

type WizardControllerOptions<TState, TAction, TStep extends string> = {
  steps: readonly TStep[];
  reducer: Reducer<TState, TAction>;
  initialState: TState;
  initialStep?: TStep;
  validateStep: (step: TStep, state: TState) => LostFieldError | null;
  publishStep: TStep;
  publishDurationMs?: number;
  onPublish?: (state: TState) => Promise<void> | void;
  onClose: () => void;
};

export function useWizardController<TState, TAction, TStep extends string>({
  steps,
  reducer,
  initialState,
  initialStep,
  validateStep,
  publishStep,
  publishDurationMs = PUBLISH_DURATION_MS,
  onPublish,
  onClose,
}: WizardControllerOptions<TState, TAction, TStep>) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [stepIndex, setStepIndex] = useState(() => {
    if (!initialStep) return 0;
    const index = steps.indexOf(initialStep);
    return index >= 0 ? index : 0;
  });
  const [error, setError] = useState<LostFieldError | null>(null);
  const [highlightedField, setHighlightedField] = useState<LostFieldErrorField | null>(null);
  const [publishStatus, setPublishStatus] = useState<PublishStatus | null>(null);

  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const fieldOffsets = useRef<Partial<Record<LostFieldErrorField, number>>>({});
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPublishingRef = useRef(false);
  const publishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const publishRunRef = useRef(0);
  const reducedMotion = useReducedMotion();

  const currentStep = (steps[stepIndex] ?? steps[0]) as TStep;

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHighlightTimer, [clearHighlightTimer]);

  useEffect(
    () => () => {
      publishRunRef.current += 1;
      if (publishTimerRef.current) {
        clearTimeout(publishTimerRef.current);
        publishTimerRef.current = null;
      }
    },
    [],
  );

  const scrollToY = useCallback((y: number, animated: boolean) => {
    const node = scrollRef.current;
    if (node && typeof node.scrollTo === 'function') {
      node.scrollTo({ y, animated });
    }
  }, []);

  useEffect(() => {
    scrollToY(0, false);
  }, [scrollToY, stepIndex]);

  const clearFeedback = useCallback(() => {
    setError(null);
    setHighlightedField(null);
    clearHighlightTimer();
  }, [clearHighlightTimer]);

  const handleFieldLayout = useCallback((field: LostFieldErrorField, y: number) => {
    fieldOffsets.current[field] = y;
  }, []);

  const showError = useCallback(
    (nextError: LostFieldError) => {
      setError(nextError);
      setHighlightedField(nextError.field);
      clearHighlightTimer();
      highlightTimerRef.current = setTimeout(() => {
        highlightTimerRef.current = null;
        setHighlightedField(null);
      }, HIGHLIGHT_DURATION_MS);
      const y = fieldOffsets.current[nextError.field] ?? 0;
      scrollToY(Math.max(0, y - 16), !reducedMotion);
    },
    [clearHighlightTimer, reducedMotion, scrollToY],
  );

  const handleNext = useCallback(() => {
    if (currentStep === publishStep && isPublishingRef.current) return;
    const nextError = validateStep(currentStep, state);
    if (nextError) {
      showError(nextError);
      return;
    }
    clearFeedback();
    if (currentStep === publishStep) {
      isPublishingRef.current = true;
      setPublishStatus('publishing');
      const runId = publishRunRef.current + 1;
      publishRunRef.current = runId;
      const timerDone = new Promise<void>((resolve) => {
        publishTimerRef.current = setTimeout(() => {
          publishTimerRef.current = null;
          resolve();
        }, publishDurationMs);
      });
      const publishDone = Promise.resolve().then(() => onPublish?.(state));
      void Promise.all([timerDone, publishDone]).then(
        () => {
          if (publishRunRef.current !== runId) return;
          setPublishStatus('success');
        },
        () => {
          if (publishRunRef.current !== runId) return;
          if (publishTimerRef.current) {
            clearTimeout(publishTimerRef.current);
            publishTimerRef.current = null;
          }
          isPublishingRef.current = false;
          setPublishStatus(null);
          showError({ field: 'contacts', message: PUBLISH_ERROR_MESSAGE });
        },
      );
      return;
    }
    if (stepIndex >= steps.length - 1) return;
    setStepIndex(stepIndex + 1);
  }, [
    clearFeedback,
    currentStep,
    onPublish,
    publishDurationMs,
    publishStep,
    showError,
    state,
    stepIndex,
    steps.length,
    validateStep,
  ]);

  const goToStep = useCallback(
    (index: number) => {
      setStepIndex(Math.min(Math.max(index, 0), steps.length - 1));
    },
    [steps.length],
  );

  const advanceStep = useCallback(() => {
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
  }, [steps.length]);

  const handleBack = useCallback(() => {
    clearFeedback();
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
  }, [clearFeedback, stepIndex]);

  const handleClose = useCallback(() => {
    clearFeedback();
    onClose();
  }, [clearFeedback, onClose]);

  return {
    state,
    dispatch,
    currentStep,
    stepIndex,
    error,
    highlightedField,
    publishStatus,
    scrollRef,
    reducedMotion,
    clearFeedback,
    handleFieldLayout,
    handleNext,
    handleBack,
    handleClose,
    goToStep,
    advanceStep,
  };
}
