import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

import type { Species } from '@/features/posts/sample-posts';
import {
  createInitialLostForm,
  LOST_WIZARD_STEPS,
  lostFormReducer,
} from '@/features/create/lost-form';
import type {
  LostFormContacts,
  LostFormLocation,
  LostFormPhoto,
  LostFormState,
  LostWizardStep,
} from '@/features/create/lost-form';
import { validateStep } from '@/features/create/validation';
import type { LostFieldError, LostFieldErrorField } from '@/features/create/validation';

import { ContactsStep } from './components/contacts-step';
import { MapStep } from './components/map-step';
import { OptionalStep } from './components/optional-step';
import { PetNameStep } from './components/pet-name-step';
import { PhotoStep } from './components/photo-step';
import type { PhotoUpdatePatch } from './components/photo-step';
import { PublishStatusScreen } from './components/publish-status-screen';
import type { PublishStatus } from './components/publish-status-screen';
import { RequiredStep } from './components/required-step';
import { SpeciesStep } from './components/species-step';
import { WizardScreen } from './components/wizard-screen';

const HIGHLIGHT_DURATION_MS = 1300;
export const PUBLISH_DURATION_MS = 1400;

export type LostWizardProps = {
  onClose: () => void;
  initialState?: LostFormState;
  initialStep?: LostWizardStep;
  onGoToMap?: () => void;
  onGoToProfile?: () => void;
  publishDurationMs?: number;
};

export function LostWizard({
  onClose,
  initialState,
  initialStep,
  onGoToMap,
  onGoToProfile,
  publishDurationMs = PUBLISH_DURATION_MS,
}: LostWizardProps) {
  const [state, dispatch] = useReducer(
    lostFormReducer,
    undefined,
    () => initialState ?? createInitialLostForm(),
  );
  const [stepIndex, setStepIndex] = useState(() => {
    if (!initialStep) return 0;
    const index = LOST_WIZARD_STEPS.indexOf(initialStep);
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
  const reducedMotion = useReducedMotion();

  const currentStep = LOST_WIZARD_STEPS[stepIndex] ?? 'species';

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHighlightTimer, [clearHighlightTimer]);

  useEffect(
    () => () => {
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
    if (currentStep === 'contacts' && isPublishingRef.current) return;
    const nextError = validateStep(currentStep, state);
    if (nextError) {
      showError(nextError);
      return;
    }
    clearFeedback();
    if (currentStep === 'contacts') {
      isPublishingRef.current = true;
      setPublishStatus('publishing');
      publishTimerRef.current = setTimeout(() => {
        publishTimerRef.current = null;
        setPublishStatus('success');
      }, publishDurationMs);
      return;
    }
    if (stepIndex >= LOST_WIZARD_STEPS.length - 1) return;
    setStepIndex(stepIndex + 1);
  }, [clearFeedback, currentStep, publishDurationMs, showError, state, stepIndex]);

  const handleBack = useCallback(() => {
    clearFeedback();
    if (stepIndex > 0) setStepIndex(stepIndex - 1);
  }, [clearFeedback, stepIndex]);

  const handleClose = useCallback(() => {
    clearFeedback();
    onClose();
  }, [clearFeedback, onClose]);

  const handleSpeciesSelect = useCallback(
    (species: Species) => {
      dispatch({ type: 'setSpecies', species });
      clearFeedback();
      setStepIndex(1);
    },
    [clearFeedback],
  );

  const handleAddPhotos = useCallback(
    (photos: LostFormPhoto[]) => {
      dispatch({ type: 'addPhotos', photos });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleRemovePhoto = useCallback(
    (id: string) => {
      dispatch({ type: 'removePhoto', id });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleReorderPhotos = useCallback(
    (from: number, to: number) => {
      dispatch({ type: 'reorderPhotos', from, to });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleUpdatePhoto = useCallback(
    (id: string, patch: PhotoUpdatePatch) => {
      dispatch({ type: 'updatePhoto', id, ...patch });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handlePetNameChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setPetName', value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleMarksChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setMarks', value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleDescriptionChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setDescription', value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleMicrochipChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setMicrochip', value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleRewardChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setReward', value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleBreedChange = useCallback(
    (breedId: number | null) => {
      dispatch({ type: 'setBreedId', breedId });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleSexChange = useCallback(
    (sex: 'male' | 'female') => {
      dispatch({ type: 'setSex', sex });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleColorToggle = useCallback(
    (colorId: number) => {
      dispatch({ type: 'toggleColor', colorId });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleEventAtChange = useCallback(
    (eventAt: string) => {
      dispatch({ type: 'setEventAt', eventAt });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleMapConfirm = useCallback(
    (location: LostFormLocation) => {
      dispatch({ type: 'setLocation', location });
      clearFeedback();
      setStepIndex((index) => Math.min(index + 1, LOST_WIZARD_STEPS.length - 1));
    },
    [clearFeedback],
  );

  const handleContactChange = useCallback(
    (field: keyof LostFormContacts, value: string) => {
      dispatch({ type: 'setContact', field, value });
      clearFeedback();
    },
    [clearFeedback],
  );

  const handleFillFromProfile = useCallback(() => {
    dispatch({ type: 'fillContactsFromProfile' });
    clearFeedback();
  }, [clearFeedback]);

  const handleGoToMap = useCallback(() => {
    onGoToMap?.();
  }, [onGoToMap]);

  const handleGoToProfile = useCallback(() => {
    onGoToProfile?.();
  }, [onGoToProfile]);

  if (publishStatus !== null) {
    return (
      <View style={styles.root}>
        <PublishStatusScreen
          onGoToMap={handleGoToMap}
          onGoToProfile={handleGoToProfile}
          species={state.species}
          status={publishStatus}
        />
      </View>
    );
  }

  let stepContent: ReactNode;
  let centerContent = false;

  if (currentStep === 'species') {
    centerContent = true;
    stepContent = <SpeciesStep onSelect={handleSpeciesSelect} selected={state.species} />;
  } else if (currentStep === 'photos') {
    stepContent = (
      <PhotoStep
        error={error?.field === 'photos' ? error.message : undefined}
        highlighted={highlightedField === 'photos'}
        onAddPhotos={handleAddPhotos}
        onFieldLayout={handleFieldLayout}
        onRemovePhoto={handleRemovePhoto}
        onReorderPhotos={handleReorderPhotos}
        onUpdatePhoto={handleUpdatePhoto}
        photos={state.photos}
      />
    );
  } else if (currentStep === 'map') {
    stepContent = (
      <MapStep location={state.location} onConfirm={handleMapConfirm} species={state.species} />
    );
  } else if (currentStep === 'petName') {
    centerContent = true;
    stepContent = (
      <PetNameStep
        error={error?.field === 'petName' ? error.message : undefined}
        highlighted={highlightedField === 'petName'}
        onChangeText={handlePetNameChange}
        onFieldLayout={handleFieldLayout}
        value={state.petName}
      />
    );
  } else if (currentStep === 'optional') {
    stepContent = (
      <OptionalStep
        description={state.description}
        marks={state.marks}
        microchip={state.microchip}
        onChangeDescription={handleDescriptionChange}
        onChangeMarks={handleMarksChange}
        onChangeMicrochip={handleMicrochipChange}
        onChangeReward={handleRewardChange}
        reward={state.reward}
      />
    );
  } else if (currentStep === 'required') {
    stepContent = (
      <RequiredStep
        breedId={state.breedId}
        colorIds={state.colorIds}
        error={error}
        eventAt={state.eventAt}
        highlightedField={highlightedField}
        onChangeBreedId={handleBreedChange}
        onChangeEventAt={handleEventAtChange}
        onChangeSex={handleSexChange}
        onFieldLayout={handleFieldLayout}
        onToggleColor={handleColorToggle}
        sex={state.sex}
        species={state.species}
      />
    );
  } else if (currentStep === 'contacts') {
    stepContent = (
      <ContactsStep
        contacts={state.contacts}
        error={error?.field === 'contacts' ? error.message : undefined}
        highlighted={highlightedField === 'contacts'}
        onChangeContact={handleContactChange}
        onFieldLayout={handleFieldLayout}
        onFillFromProfile={handleFillFromProfile}
      />
    );
  }

  const footerLabel =
    currentStep === 'species' || currentStep === 'map'
      ? undefined
      : currentStep === 'contacts'
        ? 'Опубликовать'
        : 'Далее';

  return (
    <View style={styles.root}>
      <WizardScreen
        bare={currentStep === 'map'}
        centerContent={centerContent}
        footerAboveKeyboard={currentStep === 'petName'}
        footerLabel={footerLabel}
        onBack={handleBack}
        onClose={handleClose}
        onFooterPress={handleNext}
        scrollRef={scrollRef}
        stepIndex={stepIndex}
      >
        {stepContent}
      </WizardScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
