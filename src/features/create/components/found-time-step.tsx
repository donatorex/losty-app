import { View } from 'react-native';

import { DateTimeField } from './date-time-field';
import { WizardStepIntro } from './wizard-screen';

export type FoundTimeStepProps = {
  eventAt: string;
  error?: string;
  highlighted?: boolean;
  onChange: (iso: string) => void;
  now?: Date;
};

export function FoundTimeStep({
  eventAt,
  error,
  highlighted = false,
  onChange,
  now,
}: FoundTimeStepProps) {
  return (
    <View testID="found-time-step">
      <WizardStepIntro
        subtitle="Укажите, когда вы видели животное последний раз"
        title="Когда вы его видели?"
      />
      <DateTimeField
        error={error}
        eventAt={eventAt}
        highlighted={highlighted}
        now={now}
        onChange={onChange}
        variant="stacked"
      />
    </View>
  );
}
