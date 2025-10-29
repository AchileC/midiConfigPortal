import { ref } from "vue";

export function useCanvasEvents(params: {
  placedItems: any;
  selectedComponent: any;
  selectedIds: any;
}) {
  const { placedItems, selectedComponent, selectedIds } = params;

  const handleComponentClick = (component: any) => {
    selectedComponent.value = component;
  };

  const handleSelectionSet = (ids: any[]) => {
    selectedIds.value = Array.isArray(ids) ? ids : [];
    if (selectedIds.value.length === 1) {
      const id = selectedIds.value[0];
      selectedComponent.value =
        placedItems.value.find((it: any) => it.config.id === id) || null;
    } else {
      selectedComponent.value = null;
    }
  };

  const handleSelectionToggle = (id: any) => {
    const idx = selectedIds.value.indexOf(id);
    if (idx === -1) selectedIds.value.push(id);
    else selectedIds.value.splice(idx, 1);
    if (selectedIds.value.length === 1) {
      const only = selectedIds.value[0];
      selectedComponent.value =
        placedItems.value.find((it: any) => it.config.id === only) || null;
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
