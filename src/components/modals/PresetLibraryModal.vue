<template>
  <ModalDialog aria-label="Bibliothèque de Presets" @close="onClose">
    <template #header>
      <h3>📚 Bibliothèque de Presets</h3>
    </template>

    <div class="preset-library">
      <p class="preset-library__intro">
        Chargez une configuration prédéfinie pour démarrer rapidement :
      </p>

      <div class="preset-grid">
        <div
          v-for="preset in availablePresets"
          :key="preset.id"
          class="preset-card"
        >
          <div class="preset-card__header">
            <span class="preset-card__icon">{{ preset.icon }}</span>
            <h4 class="preset-card__title">{{ preset.name }}</h4>
          </div>
          <p class="preset-card__description">{{ preset.description }}</p>
          <div class="preset-card__footer">
            <button
              class="btn btn--primary btn--load-preset"
              @click="loadPreset(preset.id)"
            >
              Charger
            </button>
          </div>
        </div>
      </div>

      <div class="preset-library__warning">
        <strong>⚠️ Attention :</strong> Le chargement d'un preset remplacera
        votre configuration actuelle. Vous pourrez annuler avec Ctrl+Z.
      </div>
    </div>

    <template #footer>
      <button class="btn" @click="onClose">Fermer</button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "@/components/modals/ModalDialog.vue";
import { computed } from "vue";
import { presets } from "@/lib/presets";

const emit = defineEmits<{
  (e: "close"): void;
  (e: "load", presetId: string): void;
}>();

const availablePresets = computed(() => presets);

function loadPreset(presetId: string) {
  emit("load", presetId);
  emit("close");
}

function onClose() {
  emit("close");
}
</script>

<style scoped>
.preset-library {
  width: 100%;
}

.preset-library__intro {
  margin-bottom: 16px;
  font-size: 14px;
  color: var(--text-secondary, #555);
}

.preset-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-bottom: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.preset-card {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  background: #fafafa;
  transition: all 0.2s ease;
}

.preset-card:hover {
  border-color: #007bff;
  box-shadow: 0 2px 8px rgba(0, 123, 255, 0.1);
}

.preset-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.preset-card__icon {
  font-size: 24px;
}

.preset-card__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary, #222);
}

.preset-card__description {
  margin: 0 0 12px 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary, #666);
}

.preset-card__footer {
  display: flex;
  justify-content: flex-end;
}

.btn--load-preset {
  padding: 6px 16px;
  font-size: 13px;
}

.preset-library__warning {
  padding: 12px;
  background: #fff3cd;
  border: 1px solid #ffc107;
  border-radius: 6px;
  font-size: 12px;
  color: #856404;
}

.preset-library__warning strong {
  color: #856404;
}

/* Responsive pour écrans plus larges */
@media (min-width: 600px) {
  .preset-grid {
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  }
}
</style>
