<template>
  <div class="header-section">
    <MidiConfig />

    <div class="header-controls">
      <div class="history-controls">
        <button
          :disabled="!canUndo"
          class="btn btn--history"
          title="Undo (Ctrl+Z)"
          @click="$emit('undo')"
        >
          ↶ Undo
        </button>
        <button
          :disabled="!canRedo"
          class="btn btn--history"
          title="Redo (Ctrl+Y)"
          @click="$emit('redo')"
        >
          ↷ Redo
        </button>
      </div>

      <div class="mode-controls">
        <button
          class="btn btn--midi-monitor"
          title="Toggle MIDI Monitor"
          @click="$emit('toggle-midi-monitor')"
        >
          📊 MIDI Monitor
        </button>
        <button
          :class="[
            'btn',
            'btn--mode',
            currentMode === 'edit' ? 'btn--mode-edit' : 'btn--mode-run',
          ]"
          :title="
            currentMode === 'edit'
              ? 'Switch to Run mode'
              : 'Switch to Edit mode'
          "
          @click="$emit('toggle-mode')"
        >
          <span v-if="currentMode === 'edit'">▶️ Run</span>
          <span v-else>🔧 Edit</span>
        </button>
      </div>

      <div class="file-controls">
        <button
          class="btn btn--file btn--clear"
          title="Clear entire canvas"
          @click="$emit('clear-all')"
        >
          🗑️ Clear All
        </button>
        <button
          class="btn btn--file btn--library"
          title="Open preset library"
          @click="$emit('open-presets')"
        >
          📚 Library
        </button>
        <button
          class="btn btn--file btn--export"
          title="Export configuration"
          @click="$emit('export')"
        >
          📄 Export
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
          title="Import configuration"
          @click="triggerImport"
        >
          📁 Import
        </button>
      </div>

      <a
        href="https://minitouch.free.nf/index.html"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--client"
        title="Visiter le site Mini Touch"
      >
        🌐 Mini Touch
      </a>

      <a
        href="https://www.buymeacoffee.com/achile"
        target="_blank"
        rel="noopener noreferrer"
        title="Support development"
      >
        <img
          src="https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=&slug=achile&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff"
        />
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
  "toggle-midi-monitor",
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
.mode-controls {
  display: flex;
  gap: 8px;
}
.file-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
