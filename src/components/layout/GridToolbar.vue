<template>
  <div class="grid-toolbar">
    <button class="toolbar-btn" title="Zoom In (+)" @click="emit('zoom-in')">
      <span>+</span>
    </button>
    <button class="toolbar-btn" title="Zoom Out (-)" @click="emit('zoom-out')">
      <span>−</span>
    </button>
    <div class="zoom-indicator" title="Zoom Level">
      {{ Math.round(zoomLevel * 100) }}%
    </div>
    <button class="toolbar-btn" title="Reset View" @click="emit('reset-view')">
      <span>⌖</span>
    </button>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  zoomLevel: number;
}>();

const emit = defineEmits(["zoom-in", "zoom-out", "reset-view"]);
</script>

<style scoped>
.grid-toolbar {
  display: flex;
  gap: 8px;
  padding: 8px;
  align-items: center;
}

.toolbar-btn {
  background: #f4f6f8;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 12px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  transition: all 0.15s ease;
  min-width: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toolbar-btn:hover {
  background: #e8eaed;
  border-color: #bbb;
}

.toolbar-btn:active {
  background: #ddd;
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
}
</style>
