/* eslint-disable no-unused-vars */
import { ref, reactive } from 'vue';

const AUTOSAVE_KEY = 'midi-config-portal:autosave';

export function usePlacement() {
  const placedItems = ref<any[]>([]);
  const nextId = ref<number>(1);

  // history
  const history = ref<any[]>([]);
  const historyIndex = ref<number>(-1);
  const maxHistorySize = 50;

  // CC usage map
  const usedCCsCounts = reactive<Record<number, number>>({});

  // safe clone helper
  const safeClone = (obj: any) => {
    try {
      if (typeof (globalThis as any).structuredClone === 'function') return (globalThis as any).structuredClone(obj);
    } catch (e) {
      // fallthrough
    }
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      const cloneValue = (v: any): any => {
        if (Array.isArray(v)) return v.map(item => cloneValue(item));
        if (v && typeof v === 'object') {
          const out: any = {};
          for (const k of Object.keys(v)) {
            if (k.startsWith('_')) continue;
            try { out[k] = cloneValue(v[k]); } catch (e) { /* skip problematic prop */ }
          }
          return out;
        }
        return v;
      };
      return cloneValue(obj);
    }
  };

  const saveToHistory = () => {
    const currentState = {
      placedItems: safeClone(placedItems.value),
      nextId: nextId.value
    };

    if (historyIndex.value < history.value.length - 1) {
      history.value = history.value.slice(0, historyIndex.value + 1);
    }

    history.value.push(currentState);
    historyIndex.value = history.value.length - 1;

    if (history.value.length > maxHistorySize) {
      history.value.shift();
      historyIndex.value--;
    }
  };

  // initialize history with current state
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

  // autosave
  const saveAutosave = () => {
    try {
      const data = { placedItems: placedItems.value, nextId: nextId.value };
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to autosave', e);
    }
  };

  const hasSavedSession = ref<boolean>(!!localStorage.getItem(AUTOSAVE_KEY));

  const restoreSession = () => {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      placedItems.value = data.placedItems || [];
      nextId.value = data.nextId || (Math.max(...(data.placedItems || []).map((it: any) => it.config?.id || 0)) + 1);
      saveToHistory();
      computeUsedCCs();
      return true;
    } catch (e) {
      console.warn('Unable to restore session', e);
      return false;
    }
  };

  // compute used CC counts
  const computeUsedCCs = () => {
    for (const k of Object.keys(usedCCsCounts)) delete usedCCsCounts[Number(k)];
    for (const it of placedItems.value) {
      const cc = it?.config?.ccNumber;
      if (typeof cc === 'number') usedCCsCounts[cc] = (usedCCsCounts[cc] || 0) + 1;
    }
  };

  // default config per type
  const getDefaultConfig = (type: string) => {
    switch (type) {
      case 'slider':
      case 'rotary':
        return { min: 0, max: 127, default: 64, currentValue: 64, offset: 0 };
      case 'dropdown':
        return { items: [{ label: 'Option 1', value: 0 }, { label: 'Option 2', value: 64 }, { label: 'Option 3', value: 127 }], selectedIndex: 0, default: 0, offset: 0 };
      case 'button':
        return { isPressed: false, pressed: 127 };
      case 'toggle_button':
        return { default: 0, isToggled: false, valueOn: 127, valueOff: 0 };
      default:
        return { value: 64, min: 0, max: 127 };
    }
  };

  // create component
  const createComponent = (type: string, x: number, y: number) => {
    const id = nextId.value++;
    const config = {
      id,
      name: `${type}_${id}`,
      ccNumber: getNextAvailableCC(),
      bg: '#007bff',
      ...getDefaultConfig(type)
    };
    return { type, x, y, config };
  };

  // get next free CC
  const getNextAvailableCC = () => {
    const used = new Set(placedItems.value.map((item: any) => item.config?.ccNumber).filter((cc: any) => cc != null));
    for (let cc = 20; cc <= 119; cc++) if (!used.has(cc)) return cc;
    return 20;
  };

  // groups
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

  const getGroupMemberIds = (groupName: string) => {
    return placedItems.value.filter((it: any) => it.config && it.config.group === groupName).map((it: any) => it.config.id).filter((id: any) => typeof id === 'number');
  };

  const toggleLockGroup = (groupName: string) => {
    const anyLocked = placedItems.value.some((it: any) => it.config.group === groupName && it.config.locked);
    for (const it of placedItems.value) {
      if (it.config && it.config.group === groupName) it.config.locked = !anyLocked;
    }
    saveToHistory();
  };

  const isGroupLocked = (groupName: string) => placedItems.value.some((it: any) => it.config.group === groupName && it.config.locked);

  const duplicateGroup = (groupName: string) => {
    let base = `${groupName}_copy`;
    let newName = base;
    let idx = 1;
    const existingNames = new Set(placedItems.value.map((it: any) => it.config.group).filter(Boolean));
    while (existingNames.has(newName)) newName = `${base}_${idx++}`;

    const toDup = placedItems.value.filter((it: any) => it.config.group === groupName);
    const idMap: Record<number, number> = {};
    for (const orig of toDup) {
      const copy = safeClone(orig);
      copy.config.id = nextId.value++;
      copy.x = copy.x + 30;
      copy.y = copy.y + 30;
      copy.config.name = (copy.config.name || copy.type) + '_copy_' + copy.config.id;
      copy.config.group = newName;
      placedItems.value.push(copy);
      idMap[orig.config.id] = copy.config.id;
    }
    saveToHistory();
    return idMap;
  };

  const confirmDeleteGroup = (groupName: string, deleteItems: boolean) => {
    if (deleteItems) {
      for (let i = placedItems.value.length - 1; i >= 0; i--) {
        if (placedItems.value[i].config.group === groupName) placedItems.value.splice(i, 1);
      }
    } else {
      for (let i = placedItems.value.length - 1; i >= 0; i--) {
        const it = placedItems.value[i];
        if (it.config && it.config.group === groupName) delete it.config.group;
      }
    }
    computeUsedCCs();
    saveToHistory();
  };

  return {
    placedItems,
    nextId,
    // history
    saveToHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    // autosave/state
    saveAutosave,
    restoreSession,
    hasSavedSession,
    // cc
    usedCCsCounts,
    computeUsedCCs,
    // placement helpers
    createComponent,
    getNextAvailableCC,
    getDefaultConfig,
    // group helpers
    groupsList,
    getGroupMemberIds,
    toggleLockGroup,
    isGroupLocked,
    duplicateGroup,
    confirmDeleteGroup
  };
}

export default usePlacement;
