import { onMounted, onUnmounted } from "vue";

export function useAppKeybinds(undo: () => void, redo: () => void) {
  const handleKeydown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey) {
      switch ((event as any).key?.toLowerCase()) {
        case "z":
          event.preventDefault();
          if ((event as any).shiftKey) redo();
          else undo();
          break;
        case "y":
          event.preventDefault();
          redo();
          break;
      }
    }
  };

  onMounted(() => {
    window.addEventListener("keydown", handleKeydown);
  });

  onUnmounted(() => {
    window.removeEventListener("keydown", handleKeydown);
  });

  return {};
}
