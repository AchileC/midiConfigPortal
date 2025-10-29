<template>
  <div
    ref="dlg"
    class="modal-dialog"
    tabindex="-1"
    role="dialog"
    :aria-label="ariaLabel"
    @click="onDialogClick"
  >
    <div class="modal">
      <header v-if="$slots.header" class="modal-header">
        <slot name="header"></slot>
      </header>
      <section class="modal-body">
        <slot></slot>
      </section>
      <footer v-if="$slots.footer" class="modal-footer">
        <slot name="footer"></slot>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";

const props = defineProps({ ariaLabel: { type: String, default: "Dialog" } });
const emit = defineEmits(["close"]);

import type { Ref } from "vue";
const dlg: Ref<HTMLElement | null> = ref(null);
let previouslyFocused: any = null;

const focusableSelector =
  'a[href], area[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]';
function getFocusableElements() {
  if (!dlg.value) return [] as HTMLElement[];
  // querySelectorAll typing is loose here, cast to any to avoid TS issues
  return Array.from(
    (dlg.value as any).querySelectorAll(focusableSelector)
  ).filter((el: any) => el.offsetParent !== null);
}

function trapTab(e: KeyboardEvent) {
  const focusable = getFocusableElements();
  if (focusable.length === 0) {
    e.preventDefault();
    return;
  }
  const first = focusable.at(0) as HTMLElement | undefined;
  const last = focusable.at(-1) as HTMLElement | undefined;
  if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first?.focus();
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last?.focus();
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    emit("close");
  } else if (e.key === "Tab") {
    trapTab(e);
  }
}

function onDialogClick(e: Event) {
  if (e.target === dlg.value) {
    emit("close");
  }
}

function onCancel(e?: Event) {
  emit("close");
}

function onClose(e?: Event) {
  emit("close");
}

onMounted(async () => {
  previouslyFocused = document.activeElement as any;
  await nextTick();
  console.log("ModalDialog mounted (overlay), ariaLabel=", props.ariaLabel);
  const focusable = getFocusableElements();
  if (focusable.length) {
    try {
      (focusable[0] as HTMLElement | undefined)?.focus();
    } catch (e) {
      console.warn("focus() failed", e);
    }
  } else if (dlg.value) {
    try {
      dlg.value.focus();
    } catch (e) {
      console.warn("dialog focus failed", e);
    }
  }
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
});
</script>

<style scoped>
.modal-dialog {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  border: none;
  background: rgba(0, 0, 0, 0.45);
  padding: 16px;
}
.modal {
  background: white;
  padding: 18px;
  border-radius: 8px;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3);
}
.modal-header {
  margin-bottom: 8px;
}
.modal-header h3 {
  margin: 0;
  font-size: 16px;
  color: var(--text-primary);
}
.modal-body {
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}
.modal-footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
</style>
