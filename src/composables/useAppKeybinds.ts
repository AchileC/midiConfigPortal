import { onMounted, onUnmounted, ref } from "vue";

export function useAppKeybinds(undo: () => void, redo: () => void) {
  const isPanMode = ref(false);

  const handleKeydown = (event: KeyboardEvent) => {
    // Spacebar to enable pan mode
    if (event.key === " " && !isPanMode.value) {
      // Prevent if typing in an input field
      const target = event.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }
      event.preventDefault();
      isPanMode.value = true;
      document.body.style.cursor = "grab";
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      switch ((event as any).key?.toLowerCase()) {
        case "z":
          event.preventDefault();
          if ((event as any).ctrlKey) redo();
          else undo();
          break;
        case "y":
          event.preventDefault();
          redo();
          break;
      }
    }
  };

  const handleKeyup = (event: KeyboardEvent) => {
    // Release spacebar to disable pan mode
    if (event.key === " " && isPanMode.value) {
      event.preventDefault();
      isPanMode.value = false;
      document.body.style.cursor = "";
    }
  };

  onMounted(() => {
    window.addEventListener("keydown", handleKeydown);
    window.addEventListener("keyup", handleKeyup);
  });

  onUnmounted(() => {
    window.removeEventListener("keydown", handleKeydown);
    window.removeEventListener("keyup", handleKeyup);
  });

  return { isPanMode };
}
