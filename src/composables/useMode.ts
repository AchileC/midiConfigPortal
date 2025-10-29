import { ref } from "vue";

export function useMode(opts: {
  setRecordHistory: (v: boolean) => void;
  saveToHistory: () => void;
}) {
  const { setRecordHistory, saveToHistory } = opts;
  const currentMode = ref<"edit" | "run">("edit");

  const toggleMode = () => {
    currentMode.value = currentMode.value === "edit" ? "run" : "edit";
    if (currentMode.value === "run") {
      try {
        setRecordHistory(false);
      } catch (e) {}
    } else {
      try {
        setRecordHistory(true);
        saveToHistory();
      } catch (e) {}
    }
  };

  return {
    currentMode,
    toggleMode,
  };
}
