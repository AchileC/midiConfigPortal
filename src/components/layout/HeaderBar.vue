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
          <svg-icon type="mdi" :path="mdiPlay" :size="15" aria-hidden="true" />
          <span>Run</span>
        </span>
        <span v-else class="btn-icon-label">
          <svg-icon
            type="mdi"
            :path="mdiPencil"
            :size="15"
            aria-hidden="true"
          />
          <span>Edit</span>
        </span>
      </button>

      <button
        v-if="currentMode === 'edit'"
        type="button"
        class="btn btn--library hide-on-mobile-bar"
        title="Open preset library"
        @click="$emit('open-presets')"
      >
        <span class="btn-icon-label">
          <svg-icon
            type="mdi"
            :path="mdiBookshelf"
            :size="15"
            aria-hidden="true"
          />
          <span>Library</span>
        </span>
      </button>

      <!-- Hidden file input excluded from keyboard Tab order -->
      <input
        ref="fileInput"
        type="file"
        accept=".json"
        class="sr-only"
        tabindex="-1"
        aria-hidden="true"
        @change="onImport"
      />

      <!-- Overflow menu for Export, Import, Mini Touch, Support -->
      <div v-if="currentMode === 'edit'" ref="menuRoot" class="header-menu">
        <button
          type="button"
          class="btn btn--surface btn--icon-only"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          aria-haspopup="menu"
          aria-label="More file and external options"
          title="File & Links"
          @click="menuOpen = !menuOpen"
        >
          <svg-icon
            type="mdi"
            :path="mdiDotsVertical"
            :size="17"
            aria-hidden="true"
          />
        </button>

        <div v-if="menuOpen" class="header-menu__popover" role="menu">
          <button
            type="button"
            class="header-menu__item show-on-mobile-menu"
            role="menuitem"
            @click="handleMenuAction('presets')"
          >
            <svg-icon
              type="mdi"
              :path="mdiBookshelf"
              :size="15"
              aria-hidden="true"
            />
            <span>Preset Library</span>
          </button>
          <button
            type="button"
            class="header-menu__item"
            role="menuitem"
            @click="handleMenuAction('export')"
          >
            <svg-icon
              type="mdi"
              :path="mdiFileExportOutline"
              :size="15"
              aria-hidden="true"
            />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            class="header-menu__item"
            role="menuitem"
            @click="handleMenuAction('import')"
          >
            <svg-icon
              type="mdi"
              :path="mdiFileImportOutline"
              :size="15"
              aria-hidden="true"
            />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            class="header-menu__item show-on-mobile-menu"
            role="menuitem"
            @click="handleMenuAction('help')"
          >
            <svg-icon
              type="mdi"
              :path="mdiHelpCircleOutline"
              :size="15"
              aria-hidden="true"
            />
            <span>Shortcuts &amp; Guide</span>
          </button>
          <div class="header-menu__divider" role="separator"></div>
          <a
            href="https://minitouch.free.nf/index.html"
            target="_blank"
            rel="noopener noreferrer"
            class="header-menu__item"
            role="menuitem"
            @click="menuOpen = false"
          >
            <svg-icon
              type="mdi"
              :path="mdiOpenInNew"
              :size="15"
              aria-hidden="true"
            />
            <span>Mini Touch Website</span>
          </a>
          <a
            href="https://www.buymeacoffee.com/achilec"
            target="_blank"
            rel="noopener noreferrer"
            class="header-menu__item"
            role="menuitem"
            @click="menuOpen = false"
          >
            <svg-icon
              type="mdi"
              :path="mdiCoffeeOutline"
              :size="15"
              aria-hidden="true"
            />
            <span>Support Development</span>
          </a>
        </div>
      </div>

      <button
        type="button"
        class="btn btn--surface btn--icon-only hide-on-mobile-bar"
        title="Shortcuts & MIDI Guide (?)"
        aria-label="Shortcuts and MIDI guide"
        @click="$emit('open-help')"
      >
        <svg-icon
          type="mdi"
          :path="mdiHelpCircleOutline"
          :size="17"
          aria-hidden="true"
        />
      </button>

      <button
        v-if="currentMode === 'edit'"
        type="button"
        class="btn btn--surface mobile-drawer-toggle"
        aria-label="Toggle tools panel"
        @click="$emit('toggle-sidebar')"
      >
        <svg-icon type="mdi" :path="mdiTune" :size="16" aria-hidden="true" />
        <span class="hide-on-xs">Tools</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import MidiConfig from "@/components/config/MidiConfig.vue";
import { ref, onMounted, onUnmounted } from "vue";
import {
  mdiPlay,
  mdiPencil,
  mdiBookshelf,
  mdiFileExportOutline,
  mdiFileImportOutline,
  mdiOpenInNew,
  mdiCoffeeOutline,
  mdiTune,
  mdiDotsVertical,
  mdiHelpCircleOutline,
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
  "open-help",
]);

const fileInput = ref<HTMLInputElement | null>(null);
const menuOpen = ref(false);
const menuRoot = ref<HTMLElement | null>(null);

const handleMenuAction = (action: "export" | "import" | "presets" | "help") => {
  menuOpen.value = false;
  if (action === "export") {
    emit("export");
  } else if (action === "import") {
    fileInput.value?.click();
  } else if (action === "presets") {
    emit("open-presets");
  } else if (action === "help") {
    emit("open-help");
  }
};

const onImport = (e: Event) => {
  emit("import-file", e);
  const target = e.target as HTMLInputElement | null;
  if (target) {
    target.value = "";
  }
};

function onDocClick(e: MouseEvent) {
  if (
    menuOpen.value &&
    menuRoot.value &&
    !menuRoot.value.contains(e.target as Node)
  ) {
    menuOpen.value = false;
  }
}

function onKeydown(e: KeyboardEvent) {
  if (menuOpen.value && e.key === "Escape") {
    menuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", onDocClick);
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  document.removeEventListener("click", onDocClick);
  window.removeEventListener("keydown", onKeydown);
});
</script>

<style scoped>
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-wrap: nowrap;
}

.brand-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 12px;
  border-right: 1px solid var(--border-light);
  flex-shrink: 0;
}

.app-brand {
  margin: 0;
  font-size: 17px;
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
  gap: 8px;
  align-items: center;
  flex-shrink: 0;
}

.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn--icon-only {
  padding: 6px 8px;
  min-width: 36px;
}

.header-menu {
  position: relative;
}

.header-menu__popover {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 190px;
  background: var(--bg-panel);
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 90;
}

.header-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  min-height: 36px;
  border: none;
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.header-menu__item:hover {
  background: var(--bg-hover);
  color: #ffffff;
}

.header-menu__divider {
  height: 1px;
  background: var(--border-light);
  margin: 4px 2px;
}

.mobile-drawer-toggle {
  display: none;
}

.show-on-mobile-menu {
  display: none;
}

@media (max-width: 768px) {
  .header-left {
    gap: 8px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .brand-cluster {
    border-right: none;
    padding-right: 0;
    min-width: 0;
  }

  .app-brand {
    font-size: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mode-badge {
    display: none;
  }

  .mobile-drawer-toggle {
    display: inline-flex;
  }
}

@media (max-width: 560px) {
  .hide-on-mobile-bar {
    display: none;
  }

  .show-on-mobile-menu {
    display: flex;
  }

  .hide-on-xs {
    display: none;
  }

  .header-controls {
    gap: 6px;
  }

  .btn--mode {
    min-width: 68px;
    padding: 6px 10px;
  }
}
</style>
