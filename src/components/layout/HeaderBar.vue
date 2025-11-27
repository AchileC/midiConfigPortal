<template>
  <div class="header-section">
    <MidiConfig @toggle-midi-monitor="$emit('toggle-midi-monitor')" />

    <div class="header-controls">
      <div class="mode-controls">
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

      <div class="external-links">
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
  </div>
</template>

<script setup lang="ts">
import MidiConfig from "@/components/config/MidiConfig.vue";
import { ref } from "vue";

const props = defineProps({
  currentMode: { type: String, default: "edit" },
});

const emit = defineEmits([
  "toggle-mode",
  "toggle-midi-monitor",
  "export",
  "import-file",
  "open-presets",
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
  gap: 16px;
  align-items: center;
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
.external-links {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: 8px;
  padding-left: 16px;
  border-left: 1px solid #e0e0e0;
}
</style>
