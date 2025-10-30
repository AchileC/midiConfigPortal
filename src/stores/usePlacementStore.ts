import { defineStore } from "pinia";
import { ref, reactive } from "vue";

const AUTOSAVE_KEY = "midi-config-portal:autosave";

export const usePlacementStore = defineStore("placement", () => {
  const placedItems = ref<any[]>([]);
  const nextId = ref<number>(1);

  const history = ref<{ placedItems: any[]; nextId: number }[]>([]);
  const historyIndex = ref<number>(-1);
  const maxHistorySize = 50;
  const recordHistory = ref<boolean>(true);

  const usedCCsCounts = reactive<Record<number, number>>({});

  const safeClone = (obj: any) => {
    try {
      if (typeof (globalThis as any).structuredClone === "function")
        return (globalThis as any).structuredClone(obj);
    } catch (e) {}
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      const cloneValue = (v: any): any => {
        if (Array.isArray(v)) return v.map((item) => cloneValue(item));
        if (v && typeof v === "object") {
          const out: any = {};
          for (const k of Object.keys(v)) {
            if (k.startsWith("_")) continue;
            try {
              out[k] = cloneValue(v[k]);
            } catch (e) {}
          }
          return out;
        }
        return v;
      };
      return cloneValue(obj);
    }
  };

  const saveToHistory = () => {
    if (!recordHistory.value) return;
    const currentState = {
      placedItems: safeClone(placedItems.value),
      nextId: nextId.value,
    };
    if (historyIndex.value < history.value.length - 1)
      history.value = history.value.slice(0, historyIndex.value + 1);
    history.value.push(currentState);
    historyIndex.value = history.value.length - 1;
    if (history.value.length > maxHistorySize) {
      history.value.shift();
      historyIndex.value--;
    }
  };

  saveToHistory();

  const undo = () => {
    if (historyIndex.value > 0) {
      historyIndex.value--;
      const state = history.value[historyIndex.value];
      placedItems.value = safeClone(state.placedItems);
      nextId.value = state.nextId;
    }
  };

  const redo = () => {
    if (historyIndex.value < history.value.length - 1) {
      historyIndex.value++;
      const state = history.value[historyIndex.value];
      placedItems.value = safeClone(state.placedItems);
      nextId.value = state.nextId;
    }
  };

  const canUndo = () => historyIndex.value > 0;
  const canRedo = () => historyIndex.value < history.value.length - 1;

  const saveAutosave = () => {
    try {
      const data = { placedItems: placedItems.value, nextId: nextId.value };
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Failed to autosave", e);
    }
  };

  const hasSavedSession = ref<boolean>(!!localStorage.getItem(AUTOSAVE_KEY));

  const restoreSession = () => {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw) as { placedItems?: any[]; nextId?: number };
      placedItems.value = data.placedItems || [];
      nextId.value =
        data.nextId ??
        Math.max(
          ...(data.placedItems || []).map((it: any) => it.config?.id || 0)
        ) + 1;
      saveToHistory();
      computeUsedCCs();
      return true;
    } catch (e) {
      console.warn("Unable to restore session", e);
      return false;
    }
  };

  const computeUsedCCs = () => {
    for (const k of Object.keys(usedCCsCounts)) delete usedCCsCounts[Number(k)];
    for (const it of placedItems.value) {
      const cc = it?.config?.ccNumber;
      if (typeof cc === "number")
        usedCCsCounts[cc] = (usedCCsCounts[cc] || 0) + 1;
    }
  };

  const getDefaultConfig = (type: string) => {
    switch (type) {
      case "slider":
      case "rotary":
        return { min: 0, max: 127, default: 64, currentValue: 64, offset: 0 };
      case "dropdown":
        return {
          items: [
            { label: "Option 1", value: 0 },
            { label: "Option 2", value: 64 },
            { label: "Option 3", value: 127 },
          ],
          selectedIndex: 0,
          default: 0,
          offset: 0,
        };
      case "button":
        return { isPressed: false, pressed: 127 };
      case "toggle_button":
        return { default: 0, isToggled: false, valueOn: 127, valueOff: 0 };
      default:
        return { value: 64, min: 0, max: 127 };
    }
  };

  const getNextAvailableCC = () => {
    const used = new Set(
      placedItems.value
        .map((item: any) => item.config?.ccNumber)
        .filter((cc: any) => cc != null)
    );
    for (let cc = 20; cc <= 119; cc++) if (!used.has(cc)) return cc;
    return 20;
  };

  const createComponent = (type: string, x: number, y: number) => {
    const id = nextId.value++;
    const config = {
      id,
      name: `${type}_${id}`,
      ccNumber: getNextAvailableCC(),
      bg: "#007bff",
      widthCells: 1,
      heightCells: 1,
      ...getDefaultConfig(type),
    };
    return { type, x, y, config };
  };

  const groupsList = () => {
    const map: Record<string, { name: string; count: number }> = {};
    for (const it of placedItems.value) {
      const g = it?.config?.group;
      if (g && g.trim().length) {
        if (!map[g]) map[g] = { name: g, count: 0 };
        map[g].count++;
      }
    }
    return Object.values(map);
  };

  const getGroupMemberIds = (groupName: string) =>
    placedItems.value
      .filter((it: any) => it.config && it.config.group === groupName)
      .map((it: any) => it.config.id)
      .filter((id: any) => typeof id === "number");

  const toggleLockGroup = (groupName: string) => {
    const anyLocked = placedItems.value.some(
      (it: any) => it.config.group === groupName && it.config.locked
    );
    for (const it of placedItems.value) {
      if (it.config && it.config.group === groupName)
        it.config.locked = !anyLocked;
    }
    saveToHistory();
  };

  const isGroupLocked = (groupName: string) =>
    placedItems.value.some(
      (it: any) => it.config.group === groupName && it.config.locked
    );

  const duplicateGroup = (groupName: string) => {
    let base = `${groupName}_copy`;
    let newName = base;
    let idx = 1;
    const existingNames = new Set(
      placedItems.value.map((it: any) => it.config.group).filter(Boolean)
    );
    while (existingNames.has(newName)) newName = `${base}_${idx++}`;
    const toDup = placedItems.value.filter(
      (it: any) => it.config.group === groupName
    );
    const idMap: Record<number, number> = {};
    for (const orig of toDup) {
      const copy = safeClone(orig);
      copy.config.id = nextId.value++;
      copy.x = copy.x + 30;
      copy.y = copy.y + 30;
      copy.config.name =
        (copy.config.name || copy.type) + "_copy_" + copy.config.id;
      copy.config.group = newName;
      placedItems.value.push(copy);
      idMap[orig.config.id] = copy.config.id;
    }
    saveToHistory();
    return idMap;
  };

  const confirmDeleteGroup = (groupName: string, deleteItems: boolean) => {
    if (deleteItems) {
      for (let i = placedItems.value.length - 1; i >= 0; i--)
        if (placedItems.value[i].config.group === groupName)
          placedItems.value.splice(i, 1);
    } else {
      for (let i = placedItems.value.length - 1; i >= 0; i--) {
        const it = placedItems.value[i];
        if (it.config && it.config.group === groupName) delete it.config.group;
      }
    }
    computeUsedCCs();
    saveToHistory();
  };

  const updateComponentProperty = (
    id: number,
    property: string,
    value: any
  ) => {
    const idx = placedItems.value.findIndex((p: any) => p?.config?.id === id);
    if (idx === -1) return false;
    if (!placedItems.value[idx].config) placedItems.value[idx].config = {};
    placedItems.value[idx].config[property] = value;
    computeUsedCCs();
    saveToHistory();
    return true;
  };

  const deleteComponent = (id: number) => {
    const idx = placedItems.value.findIndex((p: any) => p?.config?.id === id);
    if (idx === -1) return false;
    placedItems.value.splice(idx, 1);
    computeUsedCCs();
    saveToHistory();
    return true;
  };

  const duplicateComponent = (id: number) => {
    const idx = placedItems.value.findIndex((p: any) => p?.config?.id === id);
    if (idx === -1) return null;
    const orig = safeClone(placedItems.value[idx]);
    const newId = nextId.value++;
    const copy = safeClone(orig);
    copy.config = copy.config || {};
    copy.config.id = newId;
    copy.x = (copy.x || 0) + 30;
    copy.y = (copy.y || 0) + 30;
    copy.config.name = (copy.config.name || copy.type) + "_copy_" + newId;
    placedItems.value.push(copy);
    saveToHistory();
    computeUsedCCs();
    return copy;
  };

  const clearGroup = (id: number) => {
    const idx = placedItems.value.findIndex((p: any) => p?.config?.id === id);
    if (idx === -1) return false;
    if (!placedItems.value[idx].config) placedItems.value[idx].config = {};
    placedItems.value[idx].config.group = "";
    saveToHistory();
    return true;
  };

  const setRecordHistory = (enabled: boolean) => {
    recordHistory.value = !!enabled;
  };

  const isRecordingHistory = () => !!recordHistory.value;

  return {
    placedItems,
    nextId,
    saveToHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    saveAutosave,
    restoreSession,
    hasSavedSession,
    usedCCsCounts,
    computeUsedCCs,
    createComponent,
    getNextAvailableCC,
    getDefaultConfig,
    groupsList,
    getGroupMemberIds,
    toggleLockGroup,
    isGroupLocked,
    duplicateGroup,
    confirmDeleteGroup,
    updateComponentProperty,
    deleteComponent,
    duplicateComponent,
    clearGroup,
    setRecordHistory,
    isRecordingHistory,
  };
});

export default usePlacementStore;
