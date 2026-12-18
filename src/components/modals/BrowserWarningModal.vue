<template>
  <ModalDialog aria-label="Incompatible Browser" @close="$emit('dismiss')">
    <template #header>
      <div class="warning-header">
        <svg-icon
          type="mdi"
          :path="mdiAlertOutline"
          :size="20"
          class="warning-header__icon"
          aria-hidden="true"
        />
        <h3>Incompatible Browser</h3>
      </div>
    </template>

    <div class="browser-warning-content">
      <p class="warning-message">{{ message }}</p>
      <div class="browser-list">
        <h4>Compatible browsers</h4>
        <ul>
          <li>Google Chrome</li>
          <li>Microsoft Edge</li>
          <li>Opera</li>
        </ul>
      </div>
      <p class="technical-note">
        <strong>Technical note:</strong> The Web MIDI API is not supported by
        your current browser. This application requires a Chromium-based browser
        to communicate with MIDI hardware.
      </p>
    </div>

    <template #footer>
      <button class="btn btn--primary" @click="$emit('dismiss')">
        I understand
      </button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "./ModalDialog.vue";
import { mdiAlertOutline } from "@mdi/js";

defineProps<{
  message: string;
}>();

defineEmits<{
  dismiss: [];
}>();
</script>

<style scoped>
.warning-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.warning-header__icon {
  color: var(--color-warning);
}

.browser-warning-content {
  padding: 4px 0;
}

.warning-message {
  font-size: 14px;
  margin: 0 0 14px 0;
  color: var(--color-warning);
  font-weight: 500;
}

.browser-list {
  background: var(--bg-recessed);
  border: 1px solid var(--border-light);
  padding: 12px 14px;
  border-radius: var(--border-radius-lg);
  margin-bottom: 14px;
}

.browser-list h4 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: var(--text-primary);
}

.browser-list ul {
  list-style: disc;
  padding-left: 18px;
  margin: 0;
}

.browser-list li {
  padding: 2px 0;
  color: var(--color-success);
  font-weight: 500;
  font-size: 13px;
}

.technical-note {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0;
  padding: 12px 14px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: var(--border-radius-lg);
}

.technical-note strong {
  color: var(--color-warning);
}
</style>
