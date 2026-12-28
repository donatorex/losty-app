import { useMyPostsStore } from '@/stores/my-posts';
import { UndoSnackbar } from './undo-snackbar';

type PostRemovalToastProps = {
  bottomOffset?: number;
};

export function PostRemovalToast({ bottomOffset = 8 }: PostRemovalToastProps) {
  const pending = useMyPostsStore((state) => state.pending);
  const undoRemoval = useMyPostsStore((state) => state.undoRemoval);
  const dismissRemoval = useMyPostsStore((state) => state.dismissRemoval);

  return (
    <UndoSnackbar
      bottomOffset={bottomOffset}
      message={pending ? 'Объявление удалено' : ''}
      onDismiss={dismissRemoval}
      onUndo={undoRemoval}
      resetKey={pending ? `${pending.removed.record.id}-${pending.createdAt}` : ''}
      visible={pending !== null}
    />
  );
}
