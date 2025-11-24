<template>
  <ModalDialog :aria-label="title" @close="onCancel">
    <template #header>
      <h3>{{ title }}</h3>
    </template>

    <div>
      <p v-if="message">{{ message }}</p>
    </div>

    <template #footer>
      <button class="btn btn--danger" @click="onConfirm">
        {{ confirmLabel }}
      </button>
      <button class="btn" @click="onCancel">{{ cancelLabel }}</button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "./ModalDialog.vue";
const props = defineProps({
  title: { type: String, default: "Confirm" },
  message: { type: String, default: "" },
  confirmLabel: { type: String, default: "Confirm" },
  cancelLabel: { type: String, default: "Cancel" },
});
const emit = defineEmits(["confirm", "cancel", "close"]);
function onConfirm() {
  emit("confirm");
  emit("close");
}
function onCancel() {
  emit("cancel");
  emit("close");
}
</script>
