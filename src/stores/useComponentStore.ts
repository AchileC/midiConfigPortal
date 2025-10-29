import { defineStore } from "pinia";

export const useComponentStore = defineStore("component", {
  state: () => ({
    selectedComponentId: null as number | null,
  }),
  getters: {
    hasSelection: (state) => !!state.selectedComponentId,
  },
  actions: {
    setSelected(id: number | null) {
      this.selectedComponentId = id;
    },
    clearSelection() {
      this.selectedComponentId = null;
    },

    updateComponentProperty(
      placedItems: any[],
      id: number,
      property: string,
      value: any
    ) {
      if (!placedItems || !Array.isArray(placedItems)) return false;
      const idx = placedItems.findIndex((p: any) => p?.config?.id === id);
      if (idx === -1) return false;
      placedItems[idx] = {
        ...placedItems[idx],
        config: {
          ...placedItems[idx].config,
          [property]: value,
        },
      };
      return true;
    },
    deleteComponent(placedItems: any[], id: number) {
      if (!placedItems || !Array.isArray(placedItems)) return false;
      const idx = placedItems.findIndex((p: any) => p?.config?.id === id);
      if (idx === -1) return false;
      placedItems.splice(idx, 1);
      if (this.selectedComponentId === id) this.clearSelection();
      return true;
    },
    duplicateComponent(
      placedItems: any[],
      id: number,
      getNextId: () => number
    ) {
      const idx = placedItems.findIndex((p: any) => p?.config?.id === id);
      if (idx === -1) return null;
      const orig = JSON.parse(JSON.stringify(placedItems[idx]));
      const newId = getNextId();
      const copy = JSON.parse(JSON.stringify(orig));
      copy.config = copy.config || {};
      copy.config.id = newId;
      copy.x = (copy.x || 0) + 30;
      copy.y = (copy.y || 0) + 30;
      copy.config.name = (copy.config.name || copy.type) + "_copy_" + newId;
      placedItems.push(copy);
      this.setSelected(newId);
      return copy;
    },
    clearGroup(placedItems: any[], id: number) {
      const idx = placedItems.findIndex((p: any) => p?.config?.id === id);
      if (idx === -1) return false;
      placedItems[idx] = {
        ...placedItems[idx],
        config: {
          ...placedItems[idx].config,
          group: "",
        },
      };
      return true;
    },
  },
});

export default useComponentStore;
