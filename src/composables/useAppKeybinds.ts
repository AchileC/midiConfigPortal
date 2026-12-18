import { onMounted, onUnmounted, ref } from "vue";

function isInteractiveElement(target: HTMLElement | null): boolean {
  if (!target) return false;
  const tag = target.tagName;
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    tag === "BUTTON" ||
    tag === "A" ||
    tag === "SUMMARY" ||
    target.isContentEditable
  ) {
    return true;
  }
  return Boolean(
    target.closest(
      'button, a, select, input, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="option"]'
    )
  );
}

export function useAppKeybinds(
  undo: () => void,
  redo: () => void,
  onToggleHelp?: () => void
) {
  const isPanMode = ref(false);

  const handleKeydown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;

    if (
      event.key === "?" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isInteractiveElement(target)
    ) {
      if (onToggleHelp) {
        event.preventDefault();
        onToggleHelp();
      }
      return;
    }

    if (event.key === " " && !isPanMode.value) {
      if (isInteractiveElement(target)) {
        return;
      }
      event.preventDefault();
      isPanMode.value = true;
      document.body.style.cursor = "grab";
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      switch (event.key.toLowerCase()) {
        case "z":
          event.preventDefault();
          if (event.shiftKey) redo();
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
