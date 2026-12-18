<template>
  <header class="header-section">
    <div class="header-left">
      <div class="brand-cluster">
        <h1 class="app-brand">Midi Config Portal</h1>
        <span
          :class="[
            'mode-badge',
            currentMode === 'edit' ? 'mode-badge--edit' : 'mode-badge--run',
          ]"
          :aria-label="`Current mode: ${currentMode}`"
        >
          {{ currentMode === "edit" ? "EDIT" : "LIVE" }}
        </span>
      </div>

      <MidiConfig @toggle-midi-monitor="$emit('toggle-midi-monitor')" />
    </div>

    <div class="header-controls">
      <div class="mode-controls">
        <button
          type="button"
          :class="[
            'btn',
            'btn--mode',
            currentMode === 'edit' ? 'btn--mode-edit' : 'btn--mode-run',
          ]"
          :title="
            currentMode === 'edit'
              ? 'Switch to Live Run mode'
              : 'Return to Edit mode'
          "
          @click="$emit('toggle-mode')"
        >
          <span v-if="currentMode === 'edit'" class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiPlay" :size="15" />
            <span>Run</span>
          </span>
          <span v-else class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiPencil" :size="15" />
            <span>Edit</span>
          </span>
        </button>

        <button
          v-if="currentMode === 'edit'"
          type="button"
          class="btn btn--surface mobile-drawer-toggle"
          aria-label="Toggle tools panel"
          @click="$emit('toggle-sidebar')"
        >
          <svg-icon type="mdi" :path="mdiTune" :size="16" />
          <span>Tools</span>
        </button>
      </div>

      <div v-if="currentMode === 'edit'" class="file-controls">
        <button
          type="button"
          class="btn btn--library"
          title="Open preset library"
          @click="$emit('open-presets')"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiBookshelf" :size="15" />
            <span>Library</span>
          </span>
        </button>
        <button
          type="button"
          class="btn btn--export"
          title="Export configuration as JSON"
          @click="$emit('export')"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiFileExportOutline" :size="15" />
            <span>Export</span>
          </span>
        </button>
        <input
          ref="fileInput"
          type="file"
          accept=".json"
          class="sr-only"
          aria-label="Import configuration JSON file"
          @change="onImport"
        />
        <button
          type="button"
          class="btn btn--import"
          title="Import configuration JSON"
          @click="triggerImport"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiFileImportOutline" :size="15" />
            <span>Import</span>
          </span>
        </button>
      </div>

      <div v-if="currentMode === 'edit'" class="external-links">
        <a
          href="https://minitouch.free.nf/index.html"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn--client"
          title="Visit Mini Touch website"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiOpenInNew" :size="14" />
            <span>Mini Touch</span>
          </span>
        </a>
        <a
          href="https://www.buymeacoffee.com/achilec"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn--client"
          title="Support development on Buy Me a Coffee"
          aria-label="Support development"
        >
          <svg-icon type="mdi" :path="mdiCoffeeOutline" :size="15" />
        </a>
      </div>
    </div>
  </header>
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
  mdiCoffeeOutline,
  mdiTune,
} from "@mdi/js";

defineProps({
  currentMode: { type: String, default: "edit" },
});

const emit = defineEmits([
  "toggle-mode",
  "toggle-midi-monitor",
  "toggle-sidebar",
  "export",
  "import-file",
  "open-presets",
]);

const fileInput = ref<HTMLInputElement | null>(null);

const triggerImport = () => {
  fileInput.value?.click();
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
.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
}

.brand-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 10px;
  border-right: 1px solid var(--border-light);
}

.app-brand {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  white-space: nowrap;
}

.mode-badge {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 7px;
  border-radius: 999px;
}

.mode-badge--edit {
  background: rgba(56, 189, 248, 0.16);
  color: var(--color-primary);
  border: 1px solid rgba(56, 189, 248, 0.4);
}

.mode-badge--run {
  background: rgba(34, 197, 94, 0.18);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.45);
}

.header-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.mode-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.file-controls,
.external-links {
  display: flex;
  gap: 6px;
  align-items: center;
  padding-left: 10px;
  border-left: 1px solid var(--border-light);
}

.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.mobile-drawer-toggle {
  display: none;
}

@media (max-width: 1120px) {
  .header-section {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .header-controls {
    justify-content: space-between;
  }

  .file-controls,
  .external-links {
    padding-left: 0;
    border-left: none;
  }
}

@media (max-width: 768px) {
  .brand-cluster {
    border-right: none;
    padding-right: 0;
  }

  .mobile-drawer-toggle {
    display: inline-flex;
  }

  .external-links {
    display: none;
  }
}
</style>
