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
          :aria-label="`Ajouter ${item.name}`"
          @dragstart="(e) => handleDragStart(e, item.type)"
          @keydown="(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $emit('keyboard-place', item.type); } }"
        >
          <div class="preview-box" aria-hidden="true">
            <!-- Simple preview rendue par type -->
            <template v-if="item.type === 'slider'">
              <div class="slider-preview"><span></span><span></span><span></span></div>
            </template>
            <template v-else-if="item.type === 'rotary'">
              <div class="rotary-preview">◉</div>
            </template>
            <template v-else-if="item.type === 'dropdown'">
              <div class="dropdown-preview">▾</div>
            </template>
            <template v-else-if="item.type === 'button'">
              <div class="button-preview">▢</div>
            </template>
            <template v-else-if="item.type === 'toggle_button'">
              <div class="toggle-preview">◷</div>
            </template>
            <template v-else>
              <div class="generic-preview">●</div>
            </template>
          </div>
          <span class="item-name">{{ item.name }}</span>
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
  { type: 'toggle_button', name: 'Toggle Button' }
]);

const handleDragStart = (event, type) => {
  emit('dragStart', type);
  if (event && event.dataTransfer) event.dataTransfer.setData('text/plain', type);
};
</script>