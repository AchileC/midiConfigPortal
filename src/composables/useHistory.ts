import { ref, type Ref } from "vue";

interface HistoryOptions<T> {
  maxSize?: number;
  autoRecord?: boolean;
}

export function useHistory<T>(state: Ref<T>, options: HistoryOptions<T> = {}) {
  const { maxSize = 50, autoRecord = true } = options;

  const history: T[] = [];
  let historyIndex = -1;
  const recordHistory = ref<boolean>(autoRecord);

  const safeClone = <V>(obj: V): V => {
    try {
      if (
        typeof (globalThis as Record<string, unknown>).structuredClone ===
        "function"
      )
        return (
          globalThis as { structuredClone: <V>(obj: V) => V }
        ).structuredClone(obj);
    } catch (e) {}

    try {
      return JSON.parse(JSON.stringify(obj)) as V;
    } catch (e) {
      const cloneValue = <U>(v: U): U => {
        if (Array.isArray(v)) return v.map((item) => cloneValue(item)) as U;
        if (v && typeof v === "object") {
          const out: Record<string, unknown> = {};
          for (const k of Object.keys(v)) {
            if (k.startsWith("_")) continue;
            try {
              out[k] = cloneValue((v as Record<string, unknown>)[k]);
            } catch (e) {}
          }
          return out as U;
        }
        return v;
      };
      return cloneValue(obj);
    }
  };

  const saveToHistory = () => {
    if (!recordHistory.value) return;

    const currentState = safeClone(state.value);

    if (historyIndex < history.length - 1) {
      history.splice(0, history.length, ...history.slice(0, historyIndex + 1));
    }

    history.push(currentState);
    historyIndex = history.length - 1;

    if (history.length > maxSize) {
      history.shift();
      historyIndex--;
    }
  };

  const undo = () => {
    if (historyIndex > 0) {
      historyIndex--;
      const snapshot = history[historyIndex];
      state.value = safeClone(snapshot) as T;
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      const snapshot = history[historyIndex];
      state.value = safeClone(snapshot) as T;
    }
  };

  const canUndo = () => historyIndex > 0;

  const canRedo = () => historyIndex < history.length - 1;

  const setRecordHistory = (enabled: boolean) => {
    recordHistory.value = !!enabled;
  };

  const clearHistory = () => {
    history.splice(0, history.length);
    historyIndex = -1;
  };

  saveToHistory();

  return {
    saveToHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    setRecordHistory,
    clearHistory,
  };
}
