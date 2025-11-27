import { ref, type Ref } from "vue";
import type { PlacedItem } from "@/types/config";

export function useCanvasEvents(params: {
  placedItems: Ref<PlacedItem[]>;
  selectedComponent: Ref<PlacedItem | null>;
  selectedIds: Ref<number[]>;
}) {
  const { placedItems, selectedComponent, selectedIds } = params;

  const handleComponentClick = (component: PlacedItem) => {
    selectedComponent.value = component;
  };

  const handleSelectionSet = (ids: number[]) => {
    selectedIds.value = Array.isArray(ids) ? ids : [];
    if (selectedIds.value.length === 1) {
      const id = selectedIds.value[0];
      selectedComponent.value =
        placedItems.value.find((it) => it.config.id === id) || null;
    } else {
      selectedComponent.value = null;
    }
  };

  const handleSelectionToggle = (id: number) => {
    const idx = selectedIds.value.indexOf(id);
    if (idx === -1) selectedIds.value.push(id);
    else selectedIds.value.splice(idx, 1);
    if (selectedIds.value.length === 1) {
      const only = selectedIds.value[0];
      selectedComponent.value =
        placedItems.value.find((it) => it.config.id === only) || null;
    } else {
      selectedComponent.value = null;
    }
  };

  const handleSelectionClear = () => {
    selectedIds.value = [];
    selectedComponent.value = null;
  };

  return {
    handleComponentClick,
    handleSelectionSet,
    handleSelectionToggle,
    handleSelectionClear,
  };
}
