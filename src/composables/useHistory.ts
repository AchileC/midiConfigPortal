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

  /**
   * Safe cloning function that tries multiple strategies
   */
  const safeClone = <V>(obj: V): V => {
    try {
      // Try modern structuredClone if available
      if (
        typeof (globalThis as Record<string, unknown>).structuredClone ===
        "function"
      )
        return (
          globalThis as { structuredClone: <V>(obj: V) => V }
        ).structuredClone(obj);
    } catch (e) {
      // Fallback to JSON if structuredClone fails
    }

    try {
      // Try JSON serialization
      return JSON.parse(JSON.stringify(obj)) as V;
    } catch (e) {
      // Manual deep clone as last resort
      const cloneValue = <U>(v: U): U => {
        if (Array.isArray(v)) return v.map((item) => cloneValue(item)) as U;
        if (v && typeof v === "object") {
          const out: Record<string, unknown> = {};
          for (const k of Object.keys(v)) {
            // Skip private properties
            if (k.startsWith("_")) continue;
            try {
              out[k] = cloneValue((v as Record<string, unknown>)[k]);
            } catch (e) {
              // Skip properties that can't be cloned
            }
          }
          return out as U;
        }
        return v;
      };
      return cloneValue(obj);
    }
  };

  /**
   * Save current state to history
   */
  const saveToHistory = () => {
    if (!recordHistory.value) return;

    const currentState = safeClone(state.value);

    // Truncate future history if we're not at the end
    if (historyIndex < history.length - 1) {
      history.splice(0, history.length, ...history.slice(0, historyIndex + 1));
    }

    // Add new state
    history.push(currentState);
    historyIndex = history.length - 1;

    // Maintain max size
    if (history.length > maxSize) {
      history.shift();
      historyIndex--;
    }
  };

  /**
   * Undo: restore previous state
   */
  const undo = () => {
    if (historyIndex > 0) {
      historyIndex--;
      const snapshot = history[historyIndex];
      state.value = safeClone(snapshot) as T;
    }
  };

  /**
   * Redo: restore next state
   */
  const redo = () => {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      const snapshot = history[historyIndex];
      state.value = safeClone(snapshot) as T;
    }
  };

  /**
   * Check if undo is available
   */
  const canUndo = () => historyIndex > 0;

  /**
   * Check if redo is available
   */
  const canRedo = () => historyIndex < history.length - 1;

  /**
   * Enable or disable history recording
   */
  const setRecordHistory = (enabled: boolean) => {
    recordHistory.value = !!enabled;
  };

  /**
   * Clear all history
   */
  const clearHistory = () => {
    history.splice(0, history.length);
    historyIndex = -1;
  };

  // Initialize with first snapshot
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
