<template>
  <dialog ref="dlg" class="modal-dialog" @click="onDialogClick" @cancel.prevent="onCancel" @close="onClose">
    <div class="modal" :aria-label="ariaLabel">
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
  </dialog>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';

const props = defineProps({ ariaLabel: { type: String, default: 'Dialog' } });
const emit = defineEmits(['close']);

const dlg = ref(null);
let previouslyFocused = null;

const focusableSelector = 'a[href], area[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]';
function getFocusableElements() {
  if (!dlg.value) return [];
  return Array.from(dlg.value.querySelectorAll(focusableSelector)).filter(el => el.offsetParent !== null);
}

function trapTab(e) {
  const focusable = getFocusableElements();
  if (focusable.length === 0) {
    e.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') {
    emit('close');
  } else if (e.key === 'Tab') {
    trapTab(e);
  }
}

function onDialogClick(e) {
  // close when clicking on backdrop (dialog itself)
  if (e.target === dlg.value) {
    emit('close');
  }
}

function onCancel(e) {
  // prevent default native cancel and emit close
  emit('close');
}

function onClose(e) {
  // emit close for consistency
  emit('close');
}

onMounted(async () => {
  previouslyFocused = document.activeElement;
  await nextTick();
  try {
    if (dlg.value && typeof dlg.value.showModal === 'function') dlg.value.showModal();
  } catch (e) {
    // some environments may not support showModal; fallback to adding class
    console.warn('dialog.showModal() failed', e);
  }
  // focus first focusable element
  const focusable = getFocusableElements();
  if (focusable.length) focusable[0].focus(); else if (dlg.value) dlg.value.focus();
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  try {
    if (dlg.value && dlg.value.open) dlg.value.close();
  } catch (e) {}
  if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
});
</script>

<style scoped>
.modal-dialog { position: fixed; inset: 0; display:flex; align-items:center; justify-content:center; z-index:9999; border:none; background: transparent; }
.modal { background: white; padding: 18px; border-radius:8px; max-width:520px; width:100%; box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
.modal-header { margin-bottom: 8px; }
.modal-body { margin-bottom: 8px; }
.modal-footer { display:flex; gap:8px; justify-content:flex-end; }
</style>
