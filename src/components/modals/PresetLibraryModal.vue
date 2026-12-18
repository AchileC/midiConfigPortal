<template>
  <ModalDialog aria-label="Preset Library" @close="onClose">
    <template #header>
      <h3>Preset Library</h3>
    </template>

    <div class="preset-library">
      <p class="preset-library__intro">
        Load a ready-made synthesizer layout to get started quickly:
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
              type="button"
              class="btn btn--primary btn--load-preset"
              :aria-label="`Load ${preset.name} preset`"
              @click="loadPreset(preset.id)"
            >
              Load Preset
            </button>
          </div>
        </div>
      </div>

      <div class="preset-library__warning">
        <strong>Note:</strong> Loading a preset replaces the current canvas
        layout. You can undo anytime with Ctrl+Z.
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn btn--surface" @click="onClose">
        Close
      </button>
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
  margin: 0 0 14px 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.preset-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin-bottom: 14px;
  max-height: 380px;
  overflow-y: auto;
}

.preset-card {
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-lg);
  padding: 14px;
  background: var(--bg-recessed);
  transition: border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.preset-card:hover {
  border-color: var(--color-primary);
  background: #121821;
}

.preset-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.preset-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 30px;
  padding: 0 6px;
  border-radius: var(--border-radius-md);
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: var(--color-primary);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
}

.preset-card__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.preset-card__description {
  margin: 0 0 12px 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.preset-card__footer {
  display: flex;
  justify-content: flex-end;
}

.btn--load-preset {
  padding: 6px 14px;
  font-size: 13px;
}

.preset-library__warning {
  padding: 10px 12px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: var(--border-radius-md);
  font-size: 12px;
  color: var(--text-secondary);
}

.preset-library__warning strong {
  color: var(--color-warning);
}

@media (min-width: 600px) {
  .preset-grid {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }
}
</style>
