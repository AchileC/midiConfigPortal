<template>
  <div class="canvas-toolbar">
    <div class="toolbar-section">
      <h3 class="toolbar-title">Canvas Actions</h3>
      <div class="toolbar-controls">
        <button
          type="button"
          :disabled="!canUndo"
          class="btn btn--history"
          title="Undo (Ctrl+Z)"
          @click="$emit('undo')"
        >
          <svg-icon type="mdi" :path="mdiUndo" :size="15" aria-hidden="true" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          :disabled="!canRedo"
          class="btn btn--history"
          title="Redo (Ctrl+Shift+Z / Ctrl+Y)"
          @click="$emit('redo')"
        >
          <svg-icon type="mdi" :path="mdiRedo" :size="15" aria-hidden="true" />
          <span>Redo</span>
        </button>
      </div>

      <div class="toolbar-controls toolbar-controls--zoom">
        <button
          type="button"
          class="btn btn--zoom"
          title="Zoom Out"
          aria-label="Zoom out"
          @click="$emit('zoom-out')"
        >
          <svg-icon type="mdi" :path="mdiMinus" :size="16" aria-hidden="true" />
        </button>
        <div
          class="zoom-indicator"
          :title="'Zoom Level: ' + Math.round(zoomLevel * 100) + '%'"
        >
          {{ Math.round(zoomLevel * 100) }}%
        </div>
        <button
          type="button"
          class="btn btn--zoom"
          title="Zoom In"
          aria-label="Zoom in"
          @click="$emit('zoom-in')"
        >
          <svg-icon type="mdi" :path="mdiPlus" :size="16" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="btn btn--zoom"
          title="Fit all controls to view"
          aria-label="Fit to view"
          @click="$emit('reset-view')"
        >
          <svg-icon
            type="mdi"
            :path="mdiFitToScreenOutline"
            :size="16"
            aria-hidden="true"
          />
        </button>
      </div>

      <div class="toolbar-danger">
        <button
          type="button"
          class="btn btn--clear toolbar-clear-btn"
          :disabled="!hasItems"
          title="Clear entire canvas"
          @click="$emit('clear-all')"
        >
          <svg-icon
            type="mdi"
            :path="mdiDeleteSweepOutline"
            :size="15"
            aria-hidden="true"
          />
          <span>Clear Canvas</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  mdiUndo,
  mdiRedo,
  mdiPlus,
  mdiMinus,
  mdiFitToScreenOutline,
  mdiDeleteSweepOutline,
} from "@mdi/js";

defineProps({
  canUndo: { type: Boolean, default: false },
  canRedo: { type: Boolean, default: false },
  hasItems: { type: Boolean, default: false },
  zoomLevel: { type: Number, default: 1 },
});

defineEmits(["undo", "redo", "clear-all", "zoom-in", "zoom-out", "reset-view"]);
</script>

<style scoped>
.canvas-toolbar {
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--border-light);
  flex-shrink: 0;
}

.toolbar-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toolbar-title {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.toolbar-controls {
  display: flex;
  flex-direction: row;
  gap: 6px;
}

.toolbar-controls .btn {
  flex: 1 1 0;
  padding: 6px 10px;
}

.toolbar-controls--zoom .btn--zoom {
  flex: 0 0 38px;
  padding: 6px;
}

.zoom-indicator {
  flex: 1 1 auto;
  background: var(--bg-recessed);
  border: 1px solid var(--border-light);
  border-radius: var(--border-radius-md);
  padding: 6px 8px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toolbar-danger {
  padding-top: 4px;
}

.toolbar-clear-btn {
  width: 100%;
}
</style>
