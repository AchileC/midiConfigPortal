import { ref, type Ref } from "vue";
import type { PlacedItem } from "@/types/config";

export function useModalOrchestration(params: {
  placedItems: Ref<PlacedItem[]>;
  selectedIds: Ref<number[]>;
  selectedComponent: Ref<PlacedItem | null>;
  saveToHistory: () => void;
  computeUsedCCs?: () => void;
}) {
  const {
    placedItems,
    selectedIds,
    selectedComponent,
    saveToHistory,
    computeUsedCCs,
  } = params;

  const showGroupPicker = ref(false);
  const groupPickerTargetId = ref<number | null>(null);
  const showDeleteSelectedModal = ref(false);

  const onGroupAction = () => {
    try {
      showGroupPicker.value = true;
    } catch (e) {
      console.error("Error in onGroupAction", e);
      alert(
        "Erreur lors de l'ouverture du sélecteur de groupe: " +
          (e instanceof Error ? e.message : String(e))
      );
    }
  };

  const toggleLockSelected = () => {
    const anyLocked = selectedIds.value.some((id) => {
      const it = placedItems.value.find((p) => p.config.id === id);
      return it && it.config.locked;
    });
    const newLocked = !anyLocked;
    for (const id of selectedIds.value) {
      const it = placedItems.value.find((p) => p.config.id === id);
      if (it) it.config.locked = newLocked;
    }
  };

  const onToggleLockAction = () => {
    try {
      toggleLockSelected();
      saveToHistory();
    } catch (e) {
      console.error("Error in onToggleLockAction", e);
      alert(
        "Erreur lors du verrouillage/déverrouillage: " +
          (e instanceof Error ? e.message : String(e))
      );
    }
  };

  const onDeleteAction = () => {
    try {
      showDeleteSelectedModal.value = true;
    } catch (e) {
      console.error("Error in onDeleteAction", e);
      alert(
        "Erreur lors de la suppression: " +
          (e instanceof Error ? e.message : String(e))
      );
    }
  };

  const openGroupPickerForSelected = () => {
    if (!selectedComponent.value) return;
    groupPickerTargetId.value = selectedComponent.value.config.id;
    showGroupPicker.value = true;
  };

  const groupPickerSelected = (name: string) => {
    if (!name) return;
    if (groupPickerTargetId.value) {
      const it = placedItems.value.find(
        (p) => p.config.id === groupPickerTargetId.value
      );
      if (it) it.config.group = name;
      groupPickerTargetId.value = null;
    } else {
      for (const id of selectedIds.value) {
        const it = placedItems.value.find((p) => p.config.id === id);
        if (it) it.config.group = name;
      }
    }
    showGroupPicker.value = false;
    saveToHistory();
  };

  const handleGroupPickerClose = () => {
    showGroupPicker.value = false;
    groupPickerTargetId.value = null;
  };

  const deleteSelectedConfirmed = () => {
    for (let i = placedItems.value.length - 1; i >= 0; i--) {
      if (selectedIds.value.includes(placedItems.value[i].config.id))
        placedItems.value.splice(i, 1);
    }
    selectedIds.value = [];
    selectedComponent.value = null;
    showDeleteSelectedModal.value = false;
    if (computeUsedCCs) computeUsedCCs();
    saveToHistory();
  };

  return {
    showGroupPicker,
    groupPickerTargetId,
    showDeleteSelectedModal,
    onGroupAction,
    onToggleLockAction,
    onDeleteAction,
    openGroupPickerForSelected,
    groupPickerSelected,
    handleGroupPickerClose,
    deleteSelectedConfirmed,
  };
}
