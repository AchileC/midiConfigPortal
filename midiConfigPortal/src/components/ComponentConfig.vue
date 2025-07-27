<template>
  <div v-if="selectedComponent" class="config-section">
    <h3>Configuration</h3>
    <div class="info-panel">
      <p><strong>💡 Info:</strong> Les contrôleurs MIDI (CC numbers) permettent d'identifier chaque paramètre. 
      Chaque composant envoie des messages MIDI sur le canal et le contrôleur spécifiés.</p>
    </div>
    <div class="config-panel">
      <h4>{{ selectedComponent.name || selectedComponent.config.label }}</h4>
      
      <!-- Configuration pour Forme d'onde -->
      <div v-if="selectedComponent.type === 'waveform_selector'">
        <div class="config-row">
          <label>Forme d'onde:</label>
          <select v-model="selectedComponent.config.waveform" @change="updateComponent">
            <option v-for="(option, index) in selectedComponent.config.options" :key="index" :value="index">
              {{ option }}
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Canal MIDI:</label>
          <input 
            type="number" 
            min="1" 
            max="16" 
            v-model="selectedComponent.config.midiChannel"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="selectedComponent.config.ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              {{ controller.name }} (CC {{ controller.cc }})
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            type="text" 
            v-model="selectedComponent.config.label"
            @change="updateComponent"
            placeholder="Nom du composant"
          >
        </div>
      </div>

      <!-- Configuration pour Octave -->
      <div v-else-if="selectedComponent.type === 'octave_control'">
        <div class="config-row">
          <label>Octave:</label>
          <input 
            type="range" 
            min="0" 
            max="8" 
            v-model="selectedComponent.config.value"
            @input="updateComponent"
          >
          <span>{{ selectedComponent.config.value }}</span>
        </div>
        
        <div class="config-row">
          <label>Canal MIDI:</label>
          <input 
            type="number" 
            min="1" 
            max="16" 
            v-model="selectedComponent.config.midiChannel"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="selectedComponent.config.ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              {{ controller.name }} (CC {{ controller.cc }})
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            type="text" 
            v-model="selectedComponent.config.label"
            @change="updateComponent"
            placeholder="Nom du composant"
          >
        </div>
      </div>

      <!-- Configuration pour Bouton Toggle -->
      <div v-else-if="selectedComponent.type === 'toggle_button'">
        <div class="config-row">
          <label>Mode:</label>
          <select v-model="selectedComponent.config.mode" @change="updateComponent">
            <option value="toggle">Toggle (On/Off)</option>
            <option value="momentary">Momentané</option>
            <option value="cycle">Cycle valeurs</option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Valeur On:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.valueOn"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Valeur Off:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.valueOff"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Canal MIDI:</label>
          <input 
            type="number" 
            min="1" 
            max="16" 
            v-model="selectedComponent.config.midiChannel"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="selectedComponent.config.ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              {{ controller.name }} (CC {{ controller.cc }})
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            type="text" 
            v-model="selectedComponent.config.label"
            @change="updateComponent"
            placeholder="Nom du composant"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur On:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.colorOn"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur Off:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.colorOff"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration générique pour les autres types -->
      <div v-else>
        <div class="config-row" v-if="hasValueConfig">
          <label>Valeur:</label>
          <input 
            type="range" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.value"
            @input="updateComponent"
          >
          <span>{{ selectedComponent.config.value }}</span>
        </div>
        
        <div class="config-row">
          <label>Canal MIDI:</label>
          <input 
            type="number" 
            min="1" 
            max="16" 
            v-model="selectedComponent.config.midiChannel"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="selectedComponent.config.ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              {{ controller.name }} (CC {{ controller.cc }})
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            type="text" 
            v-model="selectedComponent.config.label"
            @change="updateComponent"
            placeholder="Nom du composant"
          >
        </div>
      </div>

      <div class="config-actions">
        <button @click="duplicateComponent" class="duplicate-btn">
          📋 Dupliquer
        </button>
        <button @click="deleteComponent" class="delete-btn">
          🗑️ Supprimer
        </button>
        <button @click="closeConfig" class="close-btn">
          Fermer
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useMidi } from '../composables/useMidi.js';

const props = defineProps({
  selectedComponent: Object
});

const emit = defineEmits(['update', 'duplicate', 'delete', 'close']);

const { getAllControllers } = useMidi();

const hasValueConfig = computed(() => {
  const valueTypes = [
    'inline_slider', 'range_control', 'octave_control',
    'filter', 'lfo', 'reverb', 'delay', 'wavefolder',
    'amplitude_envelope', 'pitch_envelope', 'fm_envelope', 'ring_mod_envelope', 'filter_envelope',
    'oscillator_2', 'fm_oscillator', 'ring_modulation', 'noise', 'oscillators_mix',
    'lfo_destination', 'synth_main_ctrls'
  ];
  return valueTypes.includes(props.selectedComponent?.type);
});

const updateComponent = () => {
  emit('update');
};

const duplicateComponent = () => {
  emit('duplicate');
};

const deleteComponent = () => {
  emit('delete');
};

const closeConfig = () => {
  emit('close');
};
</script>

<style scoped>
.config-section {
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px solid #eee;
}

.info-panel {
  background-color: #e3f2fd;
  padding: 8px;
  border-radius: 5px;
  margin-bottom: 10px;
  border-left: 4px solid #2196F3;
}

.info-panel p {
  margin: 0;
  font-size: 12px;
  color: #1565C0;
}

.config-panel {
  background-color: #f8f9fa;
  padding: 12px;
  border-radius: 5px;
  border: 1px solid #dee2e6;
}

.config-panel h4 {
  margin-top: 0;
  margin-bottom: 10px;
  color: #007bff;
}

.config-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  gap: 10px;
}

.config-row label {
  min-width: 80px;
  font-size: 12px;
  font-weight: bold;
  color: #333;
}

.config-row input, .config-row select {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 3px;
  font-size: 12px;
}

.config-row input[type="range"] {
  flex: 2;
}

.config-row span {
  min-width: 30px;
  text-align: center;
  font-size: 12px;
  color: #666;
}

.config-actions {
  margin-top: 15px;
  display: flex;
  gap: 10px;
}

.duplicate-btn {
  background-color: #28a745;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.duplicate-btn:hover {
  background-color: #218838;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.delete-btn:hover {
  background-color: #c82333;
}

.close-btn {
  background-color: #6c757d;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.close-btn:hover {
  background-color: #5a6268;
}
</style>
