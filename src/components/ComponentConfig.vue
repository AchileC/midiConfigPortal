<template>
  <div v-if="selectedComponent" class="config-section">
    <h3>Configuration</h3>
    <div class="info-panel">
      <p><strong>💡 Info:</strong> Les contrôleurs MIDI (CC numbers) permettent d'identifier chaque paramètre. 
      Chaque composant envoie des messages MIDI sur le canal et le contrôleur spécifiés.</p>
    </div>
    <div class="config-panel">
      <h4>{{ selectedComponent.config.name || selectedComponent.type }}</h4>
      
      <!-- Configuration pour Slider -->
      <div v-if="selectedComponent.type === 'slider'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <input 
            type="range" 
            :min="selectedComponent.config.minValue"
            :max="selectedComponent.config.maxValue"
            v-model="selectedComponent.config.currentValue"
            @input="updateComponent"
          >
          <span>{{ selectedComponent.config.currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label>Min:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.minValue"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Max:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.maxValue"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            type="number" 
            min="-127" 
            max="127" 
            v-model="selectedComponent.config.offset"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Rotary -->
      <div v-else-if="selectedComponent.type === 'rotary'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <input 
            type="range" 
            :min="selectedComponent.config.minValue"
            :max="selectedComponent.config.maxValue"
            v-model="selectedComponent.config.currentValue"
            @input="updateComponent"
          >
          <span>{{ selectedComponent.config.currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label>Min:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.minValue"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Max:</label>
          <input 
            type="number" 
            min="0" 
            max="127" 
            v-model="selectedComponent.config.maxValue"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            type="number" 
            min="-127" 
            max="127" 
            v-model="selectedComponent.config.offset"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Dropdown -->
      <div v-else-if="selectedComponent.type === 'dropdown'">
        <div class="config-row">
          <label>Options:</label>
        </div>
        <div class="dropdown-options">
          <div 
            v-for="(item, index) in selectedComponent.config.items" 
            :key="index"
            class="dropdown-option"
          >
            <input 
              type="text" 
              v-model="selectedComponent.config.items[index]"
              @change="updateComponent"
              placeholder="Option"
              class="option-input"
            >
            <button 
              @click="removeDropdownOption(index)"
              class="remove-option-btn"
              v-if="selectedComponent.config.items.length > 1"
            >
              ✕
            </button>
          </div>
          <button @click="addDropdownOption" class="add-option-btn">
            + Ajouter option
          </button>
        </div>
        
        <div class="config-row">
          <label>Sélectionné:</label>
          <select v-model="selectedComponent.config.selectedIndex" @change="updateComponent">
            <option 
              v-for="(item, index) in selectedComponent.config.items" 
              :key="index" 
              :value="index"
            >
              {{ item }}
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Button -->
      <div v-else-if="selectedComponent.type === 'button'">
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Toggle Button -->
      <div v-else-if="selectedComponent.type === 'toggle_button'">
        <div class="config-row">
          <label>Mode:</label>
          <select v-model="selectedComponent.config.mode" @change="updateComponent">
            <option value="toggle">Toggle (On/Off)</option>
            <option value="momentary">Momentané</option>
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
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Increment Button -->
      <div v-else-if="selectedComponent.type === 'increment_button'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <span class="value-display">{{ selectedComponent.config.currentValue || 0 }}</span>
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            type="number" 
            min="-127" 
            max="127" 
            v-model="selectedComponent.config.offset"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            type="color" 
            v-model="selectedComponent.config.color"
            @change="updateComponent"
          >
        </div>
      </div>
      
      <!-- Configuration MIDI commune à tous les types -->
      <div class="midi-section">
        <h5>Configuration MIDI</h5>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="selectedComponent.config.ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              CC{{ controller.cc }} - {{ controller.name }}
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            type="text" 
            v-model="selectedComponent.config.name"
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
import { useMidi } from '../composables/useMidi.js';

const props = defineProps({
  selectedComponent: Object
});

const emit = defineEmits(['update', 'duplicate', 'delete', 'close']);

const { getAllControllers } = useMidi();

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

// Gestion des options du dropdown
const addDropdownOption = () => {
  if (props.selectedComponent && props.selectedComponent.config.items) {
    props.selectedComponent.config.items.push(`Option ${props.selectedComponent.config.items.length + 1}`);
    updateComponent();
  }
};

const removeDropdownOption = (index) => {
  if (props.selectedComponent && props.selectedComponent.config.items && props.selectedComponent.config.items.length > 1) {
    props.selectedComponent.config.items.splice(index, 1);
    // Ajuster l'index sélectionné si nécessaire
    if (props.selectedComponent.config.selectedIndex >= props.selectedComponent.config.items.length) {
      props.selectedComponent.config.selectedIndex = props.selectedComponent.config.items.length - 1;
    }
    updateComponent();
  }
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
  text-transform: capitalize;
}

.midi-section {
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #dee2e6;
}

.midi-section h5 {
  margin: 0 0 10px 0;
  color: #6c757d;
  font-size: 12px;
  text-transform: uppercase;
  font-weight: bold;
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

.config-row input[type="color"] {
  width: 40px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.config-row span {
  min-width: 30px;
  text-align: center;
  font-size: 12px;
  color: #666;
}

.value-display {
  font-weight: bold;
  color: #007bff;
  background-color: #e7f1ff;
  padding: 4px 8px;
  border-radius: 3px;
}

/* Styles pour les options du dropdown */
.dropdown-options {
  width: 100%;
  margin-left: 90px;
}

.dropdown-option {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 5px;
}

.option-input {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 3px;
  font-size: 12px;
}

.remove-option-btn {
  background-color: #dc3545;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.remove-option-btn:hover {
  background-color: #c82333;
}

.add-option-btn {
  background-color: #28a745;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 11px;
  transition: background-color 0.2s;
  margin-top: 5px;
}

.add-option-btn:hover {
  background-color: #218838;
}

.config-actions {
  margin-top: 15px;
  display: flex;
  gap: 10px;
}

.duplicate-btn, .delete-btn, .close-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.duplicate-btn {
  background-color: #28a745;
  color: white;
}

.duplicate-btn:hover {
  background-color: #218838;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
}

.delete-btn:hover {
  background-color: #c82333;
}

.close-btn {
  background-color: #6c757d;
  color: white;
}

.close-btn:hover {
  background-color: #5a6268;
}
</style>
