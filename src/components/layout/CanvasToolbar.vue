<template>
  <div class="canvas-toolbar">
    <div class="toolbar-section">
      <h4 class="toolbar-title">Canvas Actions</h4>
      <div class="toolbar-controls">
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
        <button
          class="btn btn--file btn--clear"
          title="Clear entire canvas"
          @click="$emit('clear-all')"
        >
          🗑️ Clear All
        </button>
      </div>
      <div class="toolbar-controls">
        <button
          class="btn btn--zoom"
          title="Zoom In (+)"
          @click="$emit('zoom-in')"
        >
          +
        </button>
        <button
          class="btn btn--zoom"
          title="Zoom Out (-)"
          @click="$emit('zoom-out')"
        >
          −
        </button>
        <div
          class="zoom-indicator"
          :title="'Zoom Level: ' + Math.round(zoomLevel * 100) + '%'"
        >
          {{ Math.round(zoomLevel * 100) }}%
        </div>
        <button
          class="btn btn--zoom"
          title="Reset View"
          @click="$emit('reset-view')"
        >
          ⌖
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  canUndo: { type: Boolean, default: false },
  canRedo: { type: Boolean, default: false },
  zoomLevel: { type: Number, default: 1 },
});

defineEmits(["undo", "redo", "clear-all", "zoom-in", "zoom-out", "reset-view"]);
</script>

<style scoped>
.canvas-toolbar {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #eee;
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
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.toolbar-controls {
  display: flex;
  flex-direction: row;
  gap: 6px;
  flex-wrap: nowrap;
  justify-content: space-between;
}

.toolbar-controls .btn {
  flex: 1 1 auto;
  justify-content: center;
  padding: 8px 12px;
}

.btn--zoom {
  min-width: 36px;
  font-size: 16px;
  font-weight: 600;
}

.zoom-indicator {
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 500;
  color: #555;
  min-width: 60px;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
