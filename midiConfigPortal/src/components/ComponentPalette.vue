<template>
  <div class="component-palette">
    <h2>Composants MIDI</h2>
    
    <!-- Onglets pour les chapitres -->
    <div class="tabs">
      <button 
        v-for="chapter in chapters" 
        :key="chapter.id"
        @click="activeChapter = chapter.id"
        :class="['tab-button', { active: activeChapter === chapter.id }]"
      >
        {{ chapter.name }}
      </button>
    </div>

    <!-- Éléments du chapitre actif -->
    <div class="items-container">
      <div
        v-for="item in currentChapterItems"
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
import { ref, computed } from 'vue';

const emit = defineEmits(['dragStart']);

const activeChapter = ref('oscillators');

const chapters = ref([
  { id: 'oscillators', name: 'Oscillateurs' },
  { id: 'controls', name: 'Contrôles' },
  { id: 'filters', name: 'Filtres' },
  { id: 'envelopes', name: 'Enveloppes' },
  { id: 'lfo', name: 'LFO' },
  { id: 'effects', name: 'Effets' }
]);

const allItems = ref({
  oscillators: [
    { type: 'waveform_selector', name: 'OSCILLATOR 1' },
    { type: 'octave_control', name: 'Octave' },
    { type: 'shape_control', name: 'PWM/Shape' },
    { type: 'fm_oscillator', name: 'FM MODULATION' },
    { type: 'oscillator_2', name: 'OSCILLATOR 2' },
    { type: 'ring_modulation', name: 'RING MODULATION' },
    { type: 'oscillators_mix', name: 'OSCILLATORS MIX' },
    { type: 'noise', name: 'NOISE' }
  ],
  controls: [
    { type: 'inline_slider', name: 'Slider Inline' },
    { type: 'toggle_button', name: 'Bouton Toggle' },
    { type: 'range_control', name: 'Contrôle Range' },
    { type: 'number_input', name: 'Input Numérique' },
    { type: 'synth_main_ctrls', name: 'SYNTH MAIN CTRLS' }
  ],
  filters: [
    { type: 'filter', name: 'FILTER' },
    { type: 'filter_envelope', name: 'FILTER ENVELOPE' }
  ],
  envelopes: [
    { type: 'amplitude_envelope', name: 'AMPLITUDE ENVELOPE' },
    { type: 'pitch_envelope', name: 'PITCH ENVELOPE' },
    { type: 'fm_envelope', name: 'FM ENVELOPE' },
    { type: 'ring_mod_envelope', name: 'RING MOD ENVELOPE' }
  ],
  lfo: [
    { type: 'lfo', name: 'LFO' },
    { type: 'lfo_destination', name: 'LFO DESTINATION' }
  ],
  effects: [
    { type: 'reverb', name: 'REVERB' },
    { type: 'delay', name: 'DELAY' },
    { type: 'wavefolder', name: 'WAVEFOLDER' }
  ]
});

const currentChapterItems = computed(() => {
  return allItems.value[activeChapter.value] || [];
});

const handleDragStart = (type) => {
  emit('dragStart', type);
  event.dataTransfer.setData('text/plain', type);
};
</script>

<style scoped>
.component-palette {
  width: 100%;
  height: 100%;
}

.component-palette h2 {
  margin-top: 0;
  color: #333;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 20px;
  border-bottom: 2px solid #eee;
}

.tab-button {
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  background-color: transparent;
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: #666;
  border-bottom: 2px solid transparent;
  transition: all 0.3s ease;
  text-align: center;
}

.tab-button:hover {
  color: #007bff;
  background-color: #f8f9fa;
}

.tab-button.active {
  color: #007bff;
  border-bottom-color: #007bff;
  font-weight: bold;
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
