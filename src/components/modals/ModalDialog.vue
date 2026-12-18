<template>
  <div
    ref="dlg"
    class="modal-dialog"
    tabindex="-1"
    role="dialog"
    aria-modal="true"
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
let previouslyFocused: HTMLElement | null = null;

const focusableSelector =
  'a[href], area[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]';
function getFocusableElements() {
  if (!dlg.value) return [] as HTMLElement[];
  if (!dlg.value) return [] as HTMLElement[];
  const list = dlg.value.querySelectorAll<HTMLElement>(focusableSelector);
  return Array.from(list).filter((el) => el.offsetParent !== null);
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
  previouslyFocused = (document.activeElement as HTMLElement) || null;
  await nextTick();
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
  background: rgba(5, 8, 12, 0.78);
  backdrop-filter: blur(4px);
  padding: 16px;
}
.modal {
  background: var(--bg-panel);
  border: 1px solid var(--border-medium);
  padding: 20px;
  border-radius: var(--border-radius-xl);
  max-width: 540px;
  width: 100%;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.6);
  color: var(--text-primary);
}
.modal-header {
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-light);
}
.modal-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}
.modal-body {
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--text-secondary);
}
.modal-footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
}
</style>
