<template>
  <div class="component-palette">
    <h2>Composants MIDI</h2>
    
    <!-- Éléments disponibles -->
    <div class="items-container">
      <div
        v-for="item in allItems"
        :key="item.type"
        :data-item-type="item.type"
        draggable="true"
        class="draggable-item"
        @dragstart="handleDragStart(item.type)"
      >
        {{ item.name }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['dragStart']);

const allItems = ref([
  { type: 'slider', name: 'Slider' },
  { type: 'rotary', name: 'Rotary' },
  { type: 'dropdown', name: 'Drop Down List' },
  { type: 'button', name: 'Button' },
  { type: 'toggle_button', name: 'Toggle Button' },
  { type: 'increment_button', name: 'Increment Button' }
]);

const handleDragStart = (type) => {
  emit('dragStart', type);
  event.dataTransfer.setData('text/plain', type);
};
</script>

<style scoped>
.component-palette {
  width: 100%;
}

.component-palette h2 {
  margin-top: 0;
  color: #333;
}

.items-container {
  padding-top: 10px;
}

.draggable-item {
  background-color: #007bff;
  color: white;
  padding: 10px;
  margin-bottom: 10px;
  border-radius: 5px;
  cursor: grab;
  text-align: center;
  font-size: 12px;
  user-select: none;
  transition: all 0.2s ease;
}

.draggable-item:hover {
  background-color: #0056b3;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.draggable-item:active {
  cursor: grabbing;
  transform: translateY(0);
}
</style>
