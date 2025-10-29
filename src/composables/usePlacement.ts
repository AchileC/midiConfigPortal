import { storeToRefs } from "pinia";
import { usePlacementStore } from "../stores/usePlacementStore";

export function usePlacement() {
  const store = usePlacementStore();
  const refs = storeToRefs(store as any);

  return {
    placedItems: (refs as any).placedItems,
    nextId: (refs as any).nextId,
    saveToHistory: store.saveToHistory,
    undo: store.undo,
    redo: store.redo,
    canUndo: store.canUndo,
    canRedo: store.canRedo,
    saveAutosave: store.saveAutosave,
    restoreSession: store.restoreSession,
    hasSavedSession: (refs as any).hasSavedSession,
    usedCCsCounts: (refs as any).usedCCsCounts,
    computeUsedCCs: store.computeUsedCCs,
    createComponent: store.createComponent,
    getNextAvailableCC: store.getNextAvailableCC,
    getDefaultConfig: store.getDefaultConfig,
    groupsList: store.groupsList,
    getGroupMemberIds: store.getGroupMemberIds,
    toggleLockGroup: store.toggleLockGroup,
    isGroupLocked: store.isGroupLocked,
    duplicateGroup: store.duplicateGroup,
    confirmDeleteGroup: store.confirmDeleteGroup,
    updateComponentProperty: store.updateComponentProperty,
    deleteComponent: store.deleteComponent,
    duplicateComponent: store.duplicateComponent,
    clearGroup: store.clearGroup,
    setRecordHistory: store.setRecordHistory,
  };
}

export default usePlacement;
