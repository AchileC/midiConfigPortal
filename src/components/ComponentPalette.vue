<template>
  <div class="component-palette">
    <h2>Composants MIDI</h2>
    
    <!-- Éléments disponibles -->
    <div class="items-container">
      <button
        v-for="item in allItems"
        :key="item.type"
        :data-item-type="item.type"
        draggable="true"
        class="draggable-item"
        type="button"
        @dragstart="(e) => handleDragStart(e, item.type)"
        @keydown="(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $emit('keyboard-place', item.type); } }"
      >
        {{ item.name }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['dragStart','keyboard-place']);

const allItems = ref([
  { type: 'slider', name: 'Slider' },
  { type: 'rotary', name: 'Rotary' },
  { type: 'dropdown', name: 'Drop Down List' },
  { type: 'button', name: 'Button' },
  { type: 'toggle_button', name: 'Toggle Button' },
  { type: 'increment_button', name: 'Increment Button' }
]);

const handleDragStart = (event, type) => {
  emit('dragStart', type);
  if (event && event.dataTransfer) event.dataTransfer.setData('text/plain', type);
};
</script>