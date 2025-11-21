<template>
  <ModalDialog
    title="⚠️ Navigateur incompatible"
    :closable="true"
    @close="$emit('dismiss')"
  >
    <div class="browser-warning-content">
      <div class="warning-icon">⚠️</div>
      <p class="warning-message">{{ message }}</p>
      <div class="browser-list">
        <h4>Navigateurs compatibles :</h4>
        <ul>
          <li>✅ Google Chrome</li>
          <li>✅ Microsoft Edge</li>
          <li>✅ Opera</li>
        </ul>
      </div>
      <p class="technical-note">
        <strong>Note technique :</strong> L'API Web MIDI n'est pas prise en
        charge par votre navigateur actuel. Cette application nécessite un
        navigateur basé sur Chromium pour fonctionner correctement.
      </p>
    </div>
    <template #footer>
      <button class="btn btn-primary" @click="$emit('dismiss')">
        J'ai compris
      </button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "./ModalDialog.vue";

defineProps<{
  message: string;
}>();

defineEmits<{
  dismiss: [];
}>();
</script>

<style scoped>
.browser-warning-content {
  padding: 1rem;
  text-align: center;
}

.warning-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.warning-message {
  font-size: 1.1rem;
  margin-bottom: 1.5rem;
  color: #d97706;
  font-weight: 500;
}

.browser-list {
  background: #f3f4f6;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
  text-align: left;
}

.browser-list h4 {
  margin: 0 0 0.5rem 0;
  color: #374151;
}

.browser-list ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.browser-list li {
  padding: 0.25rem 0;
  color: #059669;
  font-weight: 500;
}

.technical-note {
  font-size: 0.9rem;
  color: #6b7280;
  margin-top: 1rem;
  padding: 1rem;
  background: #fef3c7;
  border-left: 4px solid #f59e0b;
  text-align: left;
  border-radius: 4px;
}

.technical-note strong {
  color: #92400e;
}
</style>
