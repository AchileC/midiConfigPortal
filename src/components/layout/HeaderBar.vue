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
          <span v-if="currentMode === 'edit'" class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiPlay" :size="14" />
            <span>Run</span>
          </span>
          <span v-else class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiPencil" :size="14" />
            <span>Edit</span>
          </span>
        </button>
      </div>

      <div class="file-controls">
        <button
          class="btn btn--file btn--library"
          title="Open preset library"
          @click="$emit('open-presets')"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiBookshelf" :size="14" />
            <span>Library</span>
          </span>
        </button>
        <button
          class="btn btn--file btn--export"
          title="Export configuration"
          @click="$emit('export')"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiFileExportOutline" :size="14" />
            <span>Export</span>
          </span>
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
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiFileImportOutline" :size="14" />
            <span>Import</span>
          </span>
        </button>
      </div>

      <div class="external-links">
        <a
          href="https://minitouch.free.nf/index.html"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn--client"
          title="Visiter le site Mini Touch"
          style="--btn-ghost-color: #666; --btn-ghost-color-hover: #555"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiOpenInNew" :size="14" />
            <span>Mini Touch</span>
          </span>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import MidiConfig from "@/components/config/MidiConfig.vue";
import { ref } from "vue";
import {
  mdiPlay,
  mdiPencil,
  mdiBookshelf,
  mdiFileExportOutline,
  mdiFileImportOutline,
  mdiOpenInNew,
} from "@mdi/js";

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
  const target = e.target as HTMLInputElement | null;
  if (target) {
    target.value = "";
  }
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
  margin-top: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.mode-controls {
  display: flex;
  gap: 8px;
}
.file-controls {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: 4px;
  padding-left: 16px;
  border-left: 1px solid #e0e0e0;
}
.external-links {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: 4px;
  padding-left: 16px;
  border-left: 1px solid #e0e0e0;
}

.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

@media (max-width: 720px) {
  .header-section {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .header-controls {
    margin-top: 0;
    gap: 10px;
  }

  .file-controls,
  .external-links {
    margin-left: 0;
    padding-left: 10px;
  }
}

@media (max-width: 520px) {
  .header-controls {
    gap: 8px;
  }

  .btn-icon-label {
    gap: 4px;
  }

  :deep(.btn) {
    font-size: 12px;
    padding: 6px 10px;
    white-space: nowrap;
  }
}
</style>
