import { useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Species } from '@/features/posts/sample-posts';
import { useMyPostsStore } from '@/stores/my-posts';
import { buildFoundPostDraft } from '@/features/create/publish-post';
import {
  createInitialFoundForm,
  FOUND_WIZARD_STEPS,
  FOUND_WIZARD_STEP_COUNT,
  foundFormReducer,
} from '@/features/create/found-form';
import type {
  FoundFormAction,
  FoundFormContacts,
  FoundFormLocation,
  FoundFormPhoto,
  FoundFormState,
  FoundWizardStep,
} from '@/features/create/found-form';
import { validateFoundStep } from '@/features/create/found-validation';
import { PUBLISH_DURATION_MS, useWizardController } from '@/features/create/use-wizard-controller';

import { ContactsStep } from './components/contacts-step';
import { FoundOptionalStep } from './components/found-optional-step';
import { FoundTimeStep } from './components/found-time-step';
import { MapStep } from './components/map-step';
import { PhotoStep } from './components/photo-step';
import type { PhotoUpdatePatch } from './components/photo-step';
import { PublishStatusScreen } from './components/publish-status-screen';
import { SpeciesStep } from './components/species-step';
import { WizardScreen } from './components/wizard-screen';

export { PUBLISH_DURATION_MS };

export type FoundWizardProps = {
  onClose: () => void;
  initialState?: FoundFormState;
  initialStep?: FoundWizardStep;
  onGoToMap?: (postId?: string) => void;
  onGoToProfile?: () => void;
  publishDurationMs?: number;
};

export function FoundWizard({
  onClose,
  initialState,
  initialStep,
  onGoToMap,
  onGoToProfile,
  publishDurationMs = PUBLISH_DURATION_MS,
}: FoundWizardProps) {
  const publishPost = useMyPostsStore((state) => state.publish);
  const publishedPostIdRef = useRef<string | null>(null);
  const handlePublish = useCallback(
    async (formState: FoundFormState) => {
      const published = await publishPost(buildFoundPostDraft(formState));
      publishedPostIdRef.current = published.id;
    },
    [publishPost],
  );
  const {
    state,
    dispatch,
    currentStep,
    stepIndex,
    error,
    highlightedField,
    publishStatus,
    scrollRef,
    clearFeedback,
    handleFieldLayout,
    handleNext,
    handleBack,
    handleClose,
    goToStep,
    advanceStep,
  } = useWizardController<FoundFormState, FoundFormAction, FoundWizardStep>({
    steps: FOUND_WIZARD_STEPS,
    reducer: foundFormReducer,
    initialState: initialState ?? createInitialFoundForm(),
    initialStep,
    validateStep: validateFoundStep,
    publishStep: 'contacts',
    publishDurationMs,
    onPublish: handlePublish,
    onClose,
  });

  const handleSpeciesSelect = useCallback(
    (species: Species) => {
      dispatch({ type: 'setSpecies', species });
      clearFeedback();
      goToStep(1);
    },
    [clearFeedback, dispatch, goToStep],
  );

  const handleAddPhotos = useCallback(
    (photos: FoundFormPhoto[]) => {
      dispatch({ type: 'addPhotos', photos });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleRemovePhoto = useCallback(
    (id: string) => {
      dispatch({ type: 'removePhoto', id });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleReorderPhotos = useCallback(
    (from: number, to: number) => {
      dispatch({ type: 'reorderPhotos', from, to });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleUpdatePhoto = useCallback(
    (id: string, patch: PhotoUpdatePatch) => {
      dispatch({ type: 'updatePhoto', id, ...patch });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleMapConfirm = useCallback(
    (location: FoundFormLocation) => {
      dispatch({ type: 'setLocation', location });
      clearFeedback();
      advanceStep();
    },
    [advanceStep, clearFeedback, dispatch],
  );

  const handleEventAtChange = useCallback(
    (eventAt: string) => {
      dispatch({ type: 'setEventAt', eventAt });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleBreedChange = useCallback(
    (breedId: number | null) => {
      dispatch({ type: 'setBreedId', breedId });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleToggleSex = useCallback(
    (sex: 'male' | 'female') => {
      dispatch({ type: 'toggleSex', sex });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleColorToggle = useCallback(
    (colorId: number) => {
      dispatch({ type: 'toggleColor', colorId });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleMarksChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setMarks', value });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleMicrochipChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setMicrochip', value });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleDescriptionChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setDescription', value });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleContactChange = useCallback(
    (field: keyof FoundFormContacts, value: string) => {
      dispatch({ type: 'setContact', field, value });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleFillFromProfile = useCallback(() => {
    dispatch({ type: 'fillContactsFromProfile' });
    clearFeedback();
  }, [clearFeedback, dispatch]);

  const handleGoToMap = useCallback(() => {
    onGoToMap?.(publishedPostIdRef.current ?? undefined);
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
    stepContent = (
      <SpeciesStep
        onSelect={handleSpeciesSelect}
        selected={state.species}
        subtitle="Выберите, кто это."
        title="Кого вы нашли?"
      />
    );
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
      <MapStep
        kind="found"
        location={state.location}
        onConfirm={handleMapConfirm}
        species={state.species}
        subtitle="Подвиньте карту и поставьте точку там, где вы видели животное в последний раз."
        title="Где вы его видели?"
      />
    );
  } else if (currentStep === 'time') {
    centerContent = true;
    stepContent = (
      <FoundTimeStep
        error={error?.field === 'time' ? error.message : undefined}
        eventAt={state.eventAt}
        highlighted={highlightedField === 'time'}
        onChange={handleEventAtChange}
      />
    );
  } else if (currentStep === 'optional') {
    stepContent = (
      <FoundOptionalStep
        breedId={state.breedId}
        colorIds={state.colorIds}
        description={state.description}
        marks={state.marks}
        microchip={state.microchip}
        onChangeBreedId={handleBreedChange}
        onChangeDescription={handleDescriptionChange}
        onChangeMarks={handleMarksChange}
        onChangeMicrochip={handleMicrochipChange}
        onToggleColor={handleColorToggle}
        onToggleSex={handleToggleSex}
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
        footerLabel={footerLabel}
        onBack={handleBack}
        onClose={handleClose}
        onFooterPress={handleNext}
        scrollRef={scrollRef}
        stepCount={FOUND_WIZARD_STEP_COUNT}
        stepIndex={stepIndex}
        title="Нашёл питомца"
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
