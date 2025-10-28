<template>
  <div class="header-section">
    <MidiConfig />

    <!-- Contrôles d'historique et fichiers -->
    <div class="header-controls">
      <!-- UNDO/REDO -->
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

      <!-- Mode Switch -->
      <div class="mode-controls">
        <button
          :class="['btn', 'btn--mode', currentMode === 'edit' ? 'btn--mode-edit' : 'btn--mode-run']"
          :title="currentMode === 'edit' ? 'Passer en mode Run' : 'Passer en mode Edit'"
          @click="$emit('toggle-mode')"
        >
          <span v-if="currentMode === 'edit'">🔧 Edit</span>
          <span v-else>▶️ Run</span>
        </button>
      </div>

      <!-- Import/Export -->
      <div class="file-controls">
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
        >
        <button
          class="btn btn--file btn--import"
          title="Importer une configuration"
          @click="triggerImport"
        >
          📁 Importer
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import MidiConfig from './MidiConfig.vue';
import { ref } from 'vue';

const props = defineProps({
  canUndo: { type: Boolean, default: false },
  canRedo: { type: Boolean, default: false },
  currentMode: { type: String, default: 'edit' }
});

const emit = defineEmits(['undo','redo','toggle-mode','export','import-file']);
const fileInput = ref(null);

const triggerImport = () => { if (fileInput.value) fileInput.value.click(); };
const onImport = (e) => { emit('import-file', e); e.target.value = ''; };
</script>

<style scoped>
.header-section { display:flex; gap:16px; align-items:flex-start; justify-content:space-between; }
.header-controls { display:flex; gap:12px; align-items:center; }
.history-controls { display:flex; gap:8px; }
.file-controls { display:flex; gap:8px; align-items:center; }
</style>
