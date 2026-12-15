import { Segmented } from '@/components/ui/segmented';
import type { SegmentedOption } from '@/components/ui/segmented';
import type { PostKindFilter } from '@/features/posts/filters';
import { palette } from '@/theme/tokens';

const KIND_OPTIONS: readonly SegmentedOption<PostKindFilter>[] = [
  { value: 'all', label: 'Все' },
  { value: 'lost', label: 'Пропали', dotColor: palette.status.lost },
  { value: 'found', label: 'Нашли', dotColor: palette.status.found },
];

type KindSegmentedProps = {
  value: PostKindFilter;
  onChange: (kind: PostKindFilter) => void;
};

export function KindSegmented({ value, onChange }: KindSegmentedProps) {
  return <Segmented onChange={onChange} options={KIND_OPTIONS} value={value} />;
}
