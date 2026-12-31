import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PostDetail } from '@/features/posts/post-detail';
import type { Species } from '@/features/posts/sample-posts';
import { preparePosterMapSafely } from '@/features/poster/poster-map';
import { useMyPostsStore } from '@/stores/my-posts';
import { buildLostPostDraft } from '@/features/create/publish-post';
import {
  createInitialLostForm,
  LOST_WIZARD_STEPS,
  LOST_WIZARD_STEP_COUNT,
  lostFormReducer,
} from '@/features/create/lost-form';
import type {
  LostFormAction,
  LostFormContacts,
  LostFormLocation,
  LostFormPhoto,
  LostFormState,
  LostWizardStep,
} from '@/features/create/lost-form';
import { validateStep } from '@/features/create/validation';
import { PUBLISH_DURATION_MS, useWizardController } from '@/features/create/use-wizard-controller';

import { ContactsStep } from './components/contacts-step';
import { MapStep } from './components/map-step';
import { OptionalStep } from './components/optional-step';
import { PetNameStep } from './components/pet-name-step';
import { PhotoStep } from './components/photo-step';
import type { PhotoUpdatePatch } from './components/photo-step';
import { PublishStatusScreen } from './components/publish-status-screen';
import { RequiredStep } from './components/required-step';
import { SpeciesStep } from './components/species-step';
import { WizardScreen } from './components/wizard-screen';

export { PUBLISH_DURATION_MS };

export type LostWizardProps = {
  onClose: () => void;
  initialState?: LostFormState;
  initialStep?: LostWizardStep;
  onGoToMap?: (postId?: string) => void;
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
  const publishPost = useMyPostsStore((state) => state.publish);
  const publishedPostIdRef = useRef<string | null>(null);
  const [publishedPost, setPublishedPost] = useState<PostDetail | null>(null);
  const [publishedMapImage, setPublishedMapImage] = useState<string | null>(null);
  const handlePublish = useCallback(
    async (formState: LostFormState) => {
      const draft = buildLostPostDraft(formState);
      const mapPromise = preparePosterMapSafely({ lng: draft.lng, lat: draft.lat });
      const [published, mapImage] = await Promise.all([publishPost(draft), mapPromise]);
      publishedPostIdRef.current = published.id;
      setPublishedPost(published);
      setPublishedMapImage(mapImage);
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
  } = useWizardController<LostFormState, LostFormAction, LostWizardStep>({
    steps: LOST_WIZARD_STEPS,
    reducer: lostFormReducer,
    initialState: initialState ?? createInitialLostForm(),
    initialStep,
    validateStep,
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
    (photos: LostFormPhoto[]) => {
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

  const handlePetNameChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setPetName', value });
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

  const handleDescriptionChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setDescription', value });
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

  const handleRewardChange = useCallback(
    (value: string) => {
      dispatch({ type: 'setReward', value });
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

  const handleSexChange = useCallback(
    (sex: 'male' | 'female') => {
      dispatch({ type: 'setSex', sex });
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

  const handleEventAtChange = useCallback(
    (eventAt: string) => {
      dispatch({ type: 'setEventAt', eventAt });
      clearFeedback();
    },
    [clearFeedback, dispatch],
  );

  const handleMapConfirm = useCallback(
    (location: LostFormLocation) => {
      dispatch({ type: 'setLocation', location });
      clearFeedback();
      advanceStep();
    },
    [advanceStep, clearFeedback, dispatch],
  );

  const handleContactChange = useCallback(
    (field: keyof LostFormContacts, value: string) => {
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
          posterMapImage={publishedMapImage}
          posterPost={publishedPost}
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
        stepCount={LOST_WIZARD_STEP_COUNT}
        stepIndex={stepIndex}
        title="Потерялся питомец"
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
