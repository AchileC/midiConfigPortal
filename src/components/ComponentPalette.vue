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