<template>
  <div ref="dlg" class="modal-dialog" tabindex="-1" role="dialog" :aria-label="ariaLabel" @click="onDialogClick">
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
  const first = focusable.at(0);
  const last = focusable.at(-1);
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
  console.log('ModalDialog mounted (overlay), ariaLabel=', props.ariaLabel);
  // focus first focusable element or the dialog container
  const focusable = getFocusableElements();
  if (focusable.length) {
    try { focusable[0].focus(); } catch (e) { console.warn('focus() failed', e); }
  } else if (dlg.value) {
    try { dlg.value.focus(); } catch (e) { console.warn('dialog focus failed', e); }
  }
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  // No native dialog to close; just restore focus
  if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
});
</script>

<style scoped>
.modal-dialog { position: fixed; inset: 0; display:flex; align-items:center; justify-content:center; z-index:9999; border:none; background: rgba(0,0,0,0.45); padding: 16px; }
.modal { background: white; padding: 18px; border-radius:8px; max-width:520px; width:100%; box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
.modal-header { margin-bottom: 8px; }
.modal-header h3 { margin:0; font-size:16px; color:var(--text-primary); }
.modal-body { margin-bottom: 8px; font-size:13px; color:var(--text-secondary); }
.modal-footer { display:flex; gap:8px; justify-content:flex-end; }
</style>
