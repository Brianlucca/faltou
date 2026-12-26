import type { AccessibilityActionEvent } from 'react-native';

export function swipeActions(onEdit?: () => void, onDelete?: () => void, deleteLabel = 'Apagar') {
  return {
    accessibilityActions: [
      ...(onEdit ? [{ name: 'edit', label: 'Editar' }] : []),
      ...(onDelete ? [{ name: 'delete', label: deleteLabel }] : []),
    ],
    onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
      if (nativeEvent.actionName === 'edit') onEdit?.();
      if (nativeEvent.actionName === 'delete') onDelete?.();
    },
  };
}
