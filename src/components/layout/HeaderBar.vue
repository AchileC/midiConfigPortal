<template>
  <div class="header-section">
    <MidiConfig />

    <div class="header-controls">
      <div class="history-controls">
        <button
          :disabled="!canUndo"
          class="btn btn--history"
          title="Annuler (Ctrl+Z)"
          @click="$emit('undo')"
        >
          ↶ Annuler
        </button>
        <button
          :disabled="!canRedo"
          class="btn btn--history"
          title="Refaire (Ctrl+Y)"
          @click="$emit('redo')"
        >
          ↷ Refaire
        </button>
      </div>

      <div class="mode-controls">
        <button
          :class="[
            'btn',
            'btn--mode',
            currentMode === 'edit' ? 'btn--mode-edit' : 'btn--mode-run',
          ]"
          :title="
            currentMode === 'edit'
              ? 'Passer en mode Run'
              : 'Passer en mode Edit'
          "
          @click="$emit('toggle-mode')"
        >
          <span v-if="currentMode === 'edit'">🔧 Edit</span>
          <span v-else>▶️ Run</span>
        </button>
      </div>

      <div class="file-controls">
        <button
          class="btn btn--file btn--clear"
          title="Effacer tout le canvas"
          @click="$emit('clear-all')"
        >
          🗑️ Effacer tout
        </button>
        <button
          class="btn btn--file btn--library"
          title="Ouvrir la bibliothèque de presets"
          @click="$emit('open-presets')"
        >
          📚 Bibliothèque
        </button>
        <button
          class="btn btn--file btn--export"
          title="Exporter la configuration"
          @click="$emit('export')"
        >
          📄 Exporter
        </button>
        <input
          ref="fileInput"
          type="file"
          accept=".json"
          style="display: none"
          @change="onImport"
        />
        <button
          class="btn btn--file btn--import"
          title="Importer une configuration"
          @click="triggerImport"
        >
          📁 Importer
        </button>
      </div>

      <a
        href="https://serialcoder.free.nf/index.html"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--client"
        title="Visiter le site Serial Coder"
      >
        🌐 Serial Coder
      </a>

      <a
        href="https://buymeacoffee.com/achile"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--donate"
        title="Soutenir le développement"
      >
        ☕ M'offrir un café
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import MidiConfig from "@/components/config/MidiConfig.vue";
import { ref } from "vue";

const props = defineProps({
  canUndo: { type: Boolean, default: false },
  canRedo: { type: Boolean, default: false },
  currentMode: { type: String, default: "edit" },
});

const emit = defineEmits([
  "undo",
  "redo",
  "toggle-mode",
  "export",
  "import-file",
  "open-presets",
  "clear-all",
]);
const fileInput = ref<HTMLInputElement | null>(null);

const triggerImport = () => {
  if (fileInput.value) fileInput.value.click();
};
const onImport = (e: Event) => {
  emit("import-file", e);
  try {
    (e.target as HTMLInputElement).value = "";
  } catch (err) {}
};
</script>

<style scoped>
.header-section {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
}
.header-controls {
  display: flex;
  gap: 12px;
  align-items: center;
}
.history-controls {
  display: flex;
  gap: 8px;
}
.file-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
