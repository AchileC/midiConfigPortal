<script setup>
import { ref, reactive } from 'vue';
import GridCanvas from './components/GridCanvas.vue';
import MidiConfig from './components/MidiConfig.vue';
import ComponentPalette from './components/ComponentPalette.vue';
import ComponentConfig from './components/ComponentConfig.vue';
import { useMidi } from './composables/useMidi.js';

const { initializeMidi } = useMidi();

// État de l'application
const placedItems = ref([]);
const selectedComponent = ref(null);
let nextId = 1;

// Initialiser MIDI au démarrage
initializeMidi();

// Gestion du drag & drop
const handleDragStart = (type) => {
  console.log('Drag started:', type);
};

const handleDrop = ({ type, x, y }) => {
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  console.log('Item dropped:', newItem);
};

const createComponent = (type, x, y) => {
  const config = {
    id: nextId++,
    label: `${type}_${nextId}`,
    midiChannel: 1,
    ccNumber: 10, // Par défaut
    ...getDefaultConfig(type)
  };

  return {
    type,
    x,
    y,
    config
  };
};

const getDefaultConfig = (type) => {
  switch (type) {
    case 'waveform_selector':
      return { waveform: 0 };
    case 'octave_control':
      return { value: 0, min: -3, max: 3 };
    case 'toggle_button':
      return { 
        pressed: false, 
        mode: 'momentary',
        valueOn: 127,
        valueOff: 0,
        colorOn: '#4CAF50',
        colorOff: '#f0f0f0'
      };
    case 'oscillator_2':
      return { waveform: 0, octave: 0, pwm: 63, transpose: 0, detune: 0 };
    case 'fm_oscillator':
    case 'fm_modulation':
      return { waveform: 0, frequency: 6, depth: 0, feedback: 0 };
    case 'ring_modulation':
      return { waveform: 0, frequency: 4, fine: 0, depth: 0 };
    case 'noise':
      return { level: 0, decay: 0, filterFc: 64, filterReso: 0 };
    case 'oscillators_mix':
      return { mix: 0 };
    case 'amplitude_envelope':
    case 'pitch_envelope':
    case 'fm_envelope':
    case 'ring_mod_envelope':
    case 'filter_envelope':
      return { attack: 0, decay: 0, sustain: 127, release: 127 };
    case 'filter':
      return { type: 0, cutoff: 64, resonance: 0, gain: 64 };
    case 'lfo':
      return { frequency: 50, waveform: 0, smooth: 0 };
    case 'lfo_destination':
      return { pitch: 0, amp: 0, filter: 0, pwm: 0 };
    case 'reverb':
      return { time: 0, depth: 0 };
    case 'delay':
      return { time: 0, feedback: 0, mix: 0 };
    case 'wavefolder':
      return { amount: 0 };
    case 'synth_main_ctrls':
      return { glide: 0, scale: 0, transpose: 0, tune: 0 };
    default:
      return { value: 64, min: 0, max: 127 };
  }
};

// Gestion de la sélection
const handleComponentClick = (component) => {
  selectedComponent.value = component;
};

// Gestion de la configuration
const handleUpdate = () => {
  // Force la mise à jour du canvas
  console.log('Component updated:', selectedComponent.value);
};

const handleDuplicate = () => {
  if (selectedComponent.value) {
    const duplicate = createComponent(
      selectedComponent.value.type,
      selectedComponent.value.x + 30,
      selectedComponent.value.y + 30
    );
    
    // Copier la configuration
    Object.assign(duplicate.config, selectedComponent.value.config);
    duplicate.config.id = nextId++;
    duplicate.config.label = `${duplicate.config.label}_copy`;
    
    placedItems.value.push(duplicate);
    selectedComponent.value = duplicate;
  }
};

const handleDelete = () => {
  if (selectedComponent.value) {
    const index = placedItems.value.findIndex(
      item => item.config.id === selectedComponent.value.config.id
    );
    if (index !== -1) {
      placedItems.value.splice(index, 1);
      selectedComponent.value = null;
    }
  }
};

const handleClose = () => {
  selectedComponent.value = null;
};

// Reset
const resetCanvas = () => {
  placedItems.value = [];
  selectedComponent.value = null;
};
</script>

<template>
  <div class="app-container">
    <!-- Header avec configuration MIDI -->
    <div class="header-section">
      <MidiConfig />
    </div>

    <!-- Corps principal -->
    <div class="main-container">
      <!-- Canvas de grille -->
      <div class="canvas-section">
        <GridCanvas 
          :placedItems="placedItems"
          :selectedComponent="selectedComponent"
          @componentClick="handleComponentClick"
          @drop="handleDrop"
          @update="handleUpdate"
        />
      </div>

      <!-- Menu latéral -->
      <div class="menu-section">
        <!-- Palette des composants -->
        <ComponentPalette @dragStart="handleDragStart" />

        <!-- Configuration du composant sélectionné -->
        <ComponentConfig 
          v-if="selectedComponent"
          :selectedComponent="selectedComponent"
          @update="handleUpdate"
          @duplicate="handleDuplicate"
          @delete="handleDelete"
          @close="handleClose"
        />

        <!-- Section reset -->
        <div class="reset-section">
          <button 
            @click="resetCanvas" 
            class="reset-button"
            :disabled="placedItems.length === 0"
          >
            🗑️ Effacer tout
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f0f0f0;
}

.header-section {
  background-color: #fff;
  border-bottom: 1px solid #eee;
  padding: 10px 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.main-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.canvas-section {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #e9e9e9;
  position: relative;
}

.menu-section {
  width: 300px;
  min-width: 300px;
  background-color: #f9f9f9;
  border-left: 1px solid #eee;
  overflow-y: auto;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.reset-section {
  margin-top: 10px;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.reset-button {
  width: 100%;
  padding: 12px 15px;
  background-color: #dc3545;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s ease;
}

.reset-button:hover:not(:disabled) {
  background-color: #c82333;
}

.reset-button:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
  opacity: 0.6;
}
</style>